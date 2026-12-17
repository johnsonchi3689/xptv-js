// Gimy TV 劇迷 (gimytw.cc) — XPTV 撥放源
// 參考:https://github.com/Yswag/xptv-extensions (jpyy.js / 4kav.js)
// 使用:於 XPTV 新增本地 JS 源,指向此檔案即可

const UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'

const appConfig = {
    ver: 1,
    title: 'Gimy劇迷',
    site: 'https://gimytw.cc',
    tabs: [
        { name: '最近更新', ext: { id: 'latest' } },
        { name: '電視劇', ext: { id: 'drama' } },
        { name: '電影', ext: { id: 'movie' } },
        { name: '綜藝', ext: { id: 'variety' } },
        { name: '動漫', ext: { id: 'anime' } },
    ],
}

// ---------- 篩選選項 ----------

function yearOptions() {
    const arr = [{ n: '全部', v: '' }]
    for (let y = 2026; y >= 2010; y--) arr.push({ n: String(y), v: String(y) })
    arr.push({ n: '更早', v: 'lt__2010' })
    return arr
}

const sortOptions = [
    { n: '時間排序', v: '-aired' },
    { n: '人氣排序', v: '-rating_count' },
]

const filterList = {
    latest: [],
    drama: [
        {
            key: 'country',
            name: '地區',
            value: [
                { n: '全部', v: '' },
                { n: '陸劇', v: 'cn' },
                { n: '韓劇', v: 'kr' },
                { n: '日劇', v: 'jp' },
                { n: '美劇', v: 'us' },
                { n: '台劇', v: 'tw' },
                { n: '港劇', v: 'hk' },
                { n: '英劇', v: 'gb' },
                { n: '海外劇', v: 'other' },
            ],
        },
        { key: 'year', name: '年份', value: yearOptions() },
        { key: 'order', name: '排序', value: sortOptions },
    ],
    movie: [
        {
            key: 'cat',
            name: '類型',
            value: [
                { n: '全部', v: '' },
                { n: '劇情片', v: 'feature' },
                { n: '動作片', v: 'action' },
                { n: '科幻片', v: 'sci' },
                { n: '喜劇片', v: 'comedy' },
                { n: '愛情片', v: 'love' },
                { n: '戰爭片', v: 'war' },
                { n: '恐怖片', v: 'horror' },
                { n: '動畫片', v: 'anime' },
                { n: '紀錄片', v: 'doc' },
                { n: '其他', v: 'other' },
            ],
        },
        {
            key: 'country',
            name: '地區',
            value: [
                { n: '全部', v: '' },
                { n: '美國', v: 'us' },
                { n: '大陸', v: 'cn' },
                { n: '韓國', v: 'kr' },
                { n: '香港', v: 'hk' },
                { n: '臺灣', v: 'tw' },
                { n: '日本', v: 'jp' },
                { n: '英國', v: 'gb' },
            ],
        },
        { key: 'year', name: '年份', value: yearOptions() },
        { key: 'order', name: '排序', value: sortOptions },
    ],
    variety: [
        {
            key: 'country',
            name: '地區',
            value: [
                { n: '全部', v: '' },
                { n: '陸綜', v: 'cn' },
                { n: '韓綜', v: 'kr' },
                { n: '台綜', v: 'tw' },
                { n: '日綜', v: 'jp' },
                { n: '歐美', v: 'west' },
            ],
        },
        { key: 'year', name: '年份', value: yearOptions() },
        { key: 'order', name: '排序', value: sortOptions },
    ],
    anime: [
        {
            key: 'country',
            name: '地區',
            value: [
                { n: '全部', v: '' },
                { n: '日漫', v: 'jp' },
                { n: '國漫', v: 'cn' },
                { n: '韓漫', v: 'kr' },
                { n: '歐美', v: 'west' },
            ],
        },
        { key: 'year', name: '年份', value: yearOptions() },
        { key: 'order', name: '排序', value: sortOptions },
    ],
}

// ---------- 介面 ----------

async function getLocalInfo() {
    return jsonify({
        ver: 1,
        name: 'Gimy劇迷(本地)',
        api: 'csp_gimytw_local',
    })
}

async function getConfig() {
    return jsonify(appConfig)
}

async function getCards(ext) {
    ext = argsify(ext)
    const { id, page = 1, filters = {} } = ext

    let url = `${appConfig.site}/${id}/`
    if (id === 'latest') {
        if (page > 1) url += `?page=${page}`
    } else {
        const cat = filters.cat || ''
        const country = filters.country || ''
        const year = filters.year || ''
        const order = filters.order || '-aired'
        const qs = [`page=${page}`, `cat=${cat}`, `country=${country}`, `year=${year}`, `order_by=${order}`]
        url += `?${qs.join('&')}`
    }

    $print(`getCards: ${url}`)
    const { data } = await $fetch.get(url, { headers: { 'User-Agent': UA } })

    const cards = []
    const lis = $html.elements(data, 'li')
    lis.forEach((li) => {
        const name = $html.text(li, '.title h5 a')
        if (!name) return
        const href = $html.attr(li, '.title h5 a', 'href')
        const pic = $html.attr(li, 'a.video-pic', 'data-original')
        const remark = $html.text(li, 'span.note')
        cards.push({
            vod_id: href,
            vod_name: name.trim(),
            vod_pic: pic ? appConfig.site + pic : '',
            vod_remarks: (remark || '').trim(),
            ext: { url: appConfig.site + href },
        })
    })

    return jsonify({ list: cards, filter: filterList[id] || [] })
}

async function getTracks(ext) {
    ext = argsify(ext)
    const { url } = ext

    const { data } = await $fetch.get(url, { headers: { 'User-Agent': UA } })

    const tracks = []
    const eps = $html.elements(data, '.playlist li')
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

    // 1. 播放頁 → 取 iframe 的 /_watch/xxx
    const { data } = await $fetch.get(url, { headers: { 'User-Agent': UA } })
    const watchHref = $html.attr(data, 'iframe[name="p-frame"]', 'src') || $html.attr(data, 'iframe', 'src')
    if (!watchHref) return jsonify({ urls: [] })

    // 2. /_watch/xxx → 取 m3u8
    const watchUrl = watchHref.startsWith('http') ? watchHref : appConfig.site + watchHref
    const { data: watchData } = await $fetch.get(watchUrl, { headers: { 'User-Agent': UA } })
    const m = watchData.match(/var\s+url\s*=\s*'([^']+)'/)
    if (!m) return jsonify({ urls: [] })

    return jsonify({ urls: [m[1]] })
}

async function search(ext) {
    ext = argsify(ext)
    const { text, page = 1 } = ext

    let url = `${appConfig.site}/search?q=${encodeURIComponent(text)}`
    if (page > 1) url += `&page=${page}`

    const { data } = await $fetch.get(url, { headers: { 'User-Agent': UA } })

    const cards = []
    const items = $html.elements(data, '.details-info-min')
    items.forEach((item) => {
        const href = $html.attr(item, 'a.video-pic', 'href')
        const name = $html.text(item, 'ul.info li a')
        const pic = $html.attr(item, 'a.video-pic', 'data-original')
        if (!href || !name) return
        cards.push({
            vod_id: href,
            vod_name: name.trim(),
            vod_pic: pic ? appConfig.site + pic : '',
            ext: { url: appConfig.site + href },
        })
    })

    return jsonify({ list: cards })
}
