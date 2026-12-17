// DramasQ (dramasq.io) — XPTV 撥放源
// 使用:於 XPTV 新增本地 JS 源,指向此檔案即可

const UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'

const appConfig = {
    ver: 1,
    title: 'DramasQ',
    site: 'https://dramasq.io',
    tabs: [
        { name: '最近更新', ext: { id: 'latest' } },
        { name: '最新上架', ext: { id: 'new' } },
        { name: '台劇', ext: { id: 'tw' } },
        { name: '陸劇', ext: { id: 'cn' } },
        { name: '韓劇', ext: { id: 'kr' } },
        { name: '日劇', ext: { id: 'jp' } },
        { name: '美劇', ext: { id: 'us' } },
        { name: '全部戲劇', ext: { id: 'all' } },
    ],
}

const tabPaths = {
    latest: '/latest/',
    new: '/new/',
    tw: '/type-tv/tw/',
    cn: '/type-tv/cn/',
    kr: '/type-tv/kr/',
    jp: '/type-tv/jp/',
    us: '/type-tv/us/',
    all: '/all/',
}

function cleanName(t) {
    return t
        .replace(/^\s*\([^)]*\)\s*\([^)]*\)\s*/, '')
        .replace(/\s*\(\d{4}\)\s*$/, '')
        .trim()
}

// ---------- 介面 ----------

async function getLocalInfo() {
    return jsonify({
        ver: 1,
        name: 'DramasQ(本地)',
        api: 'csp_dramasq_local',
    })
}

async function getConfig() {
    return jsonify(appConfig)
}

async function getCards(ext) {
    ext = argsify(ext)
    const { id, page = 1 } = ext

    let url = appConfig.site + (tabPaths[id] || tabPaths.latest)
    if (page > 1) url += (url.includes('?') ? '&' : '?') + 'page=' + page

    $print(`getCards: ${url}`)
    const { data } = await $fetch.get(url, { headers: { 'User-Agent': UA } })

    const cards = []

    if (id === 'all') {
        // 全部戲劇:ul#items > li[cat] > a.drama
        const lis = $html.elements(data, '#items li')
        lis.forEach((li) => {
            const raw = $html.text(li, 'a')
            const href = $html.attr(li, 'a', 'href')
            if (!href) return
            const regionMatch = raw.match(/^\s*\(([^)]*)\)/)
            const idMatch = href.match(/\/detail\/(\d+)\.html/)
            cards.push({
                vod_id: href,
                vod_name: cleanName(raw),
                vod_pic: idMatch ? `${appConfig.site}/ssimg/${idMatch[1]}.jpg` : '',
                vod_remarks: regionMatch ? regionMatch[1] : '',
                ext: { url: appConfig.site + href },
            })
        })
    } else {
        // 列表頁:.card > a[href=/detail/...]
        const cardEls = $html.elements(data, '.card')
        cardEls.forEach((card) => {
            const name = $html.text(card, '.title')
            const href = $html.attr(card, 'a', 'href')
            if (!href || !name) return
            const pic = $html.attr(card, 'img', 'src')
            const region = $html.text(card, '.icon-region')
            const year = $html.text(card, '.icon-other')
            cards.push({
                vod_id: href,
                vod_name: cleanName(name),
                vod_pic: pic ? appConfig.site + pic : '',
                vod_remarks: (region || year || '').trim(),
                ext: { url: appConfig.site + href },
            })
        })
    }

    return jsonify({ list: cards })
}

async function getTracks(ext) {
    ext = argsify(ext)
    const { url } = ext

    const { data } = await $fetch.get(url, { headers: { 'User-Agent': UA } })

    const tracks = []
    const eps = $html.elements(data, '.eps li')
    eps.forEach((li) => {
        const name = $html.text(li, 'a')
        const href = $html.attr(li, 'a', 'href')
        if (!href) return
        tracks.push({ name: (name || '').trim(), ext: { url: appConfig.site + href } })
    })

    if (!tracks.length) {
        tracks.push({ name: '播放', ext: { url } })
    }

    return jsonify({ list: [{ title: '默认分组', tracks }] })
}

async function getPlayinfo(ext) {
    ext = argsify(ext)
    const { url } = ext

    // /vodplay/{id}/{ep}.html → /drq/{id}/{ep} (JSON API)
    const m = url.match(/\/vodplay\/([^/]+)\/([^/.]+)\.html/)
    if (!m) return jsonify({ urls: [] })

    const apiUrl = `${appConfig.site}/drq/${m[1]}/${m[2]}`
    const { data } = await $fetch.get(apiUrl, { headers: { 'User-Agent': UA } })
    const json = typeof data === 'string' ? JSON.parse(data) : data

    const v = json && json.video_plays && json.video_plays[0] && json.video_plays[0].v_data
    return jsonify({ urls: v ? [v] : [] })
}

async function search(ext) {
    ext = argsify(ext)
    const { text, page = 1 } = ext

    let url = `${appConfig.site}/search?q=${encodeURIComponent(text)}`
    if (page > 1) url += `&page=${page}`

    const { data } = await $fetch.get(url, { headers: { 'User-Agent': UA } })

    const cards = []
    const lis = $html.elements(data, '.list li')
    lis.forEach((li) => {
        const name = $html.text(li, 'a')
        const href = $html.attr(li, 'a', 'href')
        if (!href || !name) return
        const idMatch = href.match(/\/detail\/(\d+)\.html/)
        cards.push({
            vod_id: href,
            vod_name: name.trim(),
            vod_pic: idMatch ? `${appConfig.site}/ssimg/${idMatch[1]}.jpg` : '',
            ext: { url: appConfig.site + href },
        })
    })

    return jsonify({ list: cards })
}
