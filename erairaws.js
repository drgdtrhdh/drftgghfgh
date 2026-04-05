/**
 * Erai-raws - Premium fansub group known for fast, high-quality simulcast releases
 * Directly scrapes their RSS feed for reliable results
 */
export default new class EraiRaws {
  rss = 'https://www.erai-raws.info/episodes/feed/'

  parseSize (sizeStr = '') {
    const m = sizeStr.match(/([\d.]+)\s*(KiB|MiB|GiB|MB|GB)/i)
    if (!m) return 0
    const v = parseFloat(m[1])
    switch (m[2].toUpperCase()) {
      case 'KIB': return v * 1024
      case 'MIB': case 'MB': return v * 1024 ** 2
      case 'GIB': case 'GB': return v * 1024 ** 3
      default: return 0
    }
  }

  parseRSS (xml) {
    const results = []
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]

    for (const [, content] of items) {
      const title   = content.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)?.[1]?.trim()
                   || content.match(/<title>(.*?)<\/title>/)?.[1]?.trim()
      const magnet  = content.match(/href="(magnet:[^"]+)"/)?.[1]
                   || content.match(/<link>(magnet:[^<]+)<\/link>/)?.[1]
      const hash    = magnet?.match(/btih:([a-fA-F0-9]{40})/i)?.[1]?.toLowerCase()
      const pubDate = content.match(/<pubDate>(.*?)<\/pubDate>/)?.[1]
      const desc    = content.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/)?.[1] || ''
      const size    = this.parseSize(desc.match(/([\d.]+ (?:MiB|GiB|MB|GB))/i)?.[1] || '')

      if (!title || !hash) continue

      // Erai-raws always includes resolution in title like [1080p] or [720p]
      results.push({
        title,
        link: magnet || hash,
        hash,
        seeders: 0,
        leechers: 0,
        downloads: 0,
        size,
        date: pubDate ? new Date(pubDate) : new Date(),
        verified: true, // Erai-raws is a trusted group
        type: 'alt',
        accuracy: 'high'
      })
    }

    return results
  }

  normalize (title) {
    return title.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim()
  }

  matches (torrentTitle, searchTitle) {
    const norm = this.normalize(torrentTitle)
    const query = this.normalize(searchTitle)
    // Check each word of query appears in the torrent title
    return query.split(' ').every(word => word.length < 2 || norm.includes(word))
  }

  async fetchFeed (page = 1) {
    const url = page === 1 ? this.rss : `${this.rss}?paged=${page}`
    const res = await fetch(url)
    if (!res.ok) return []
    return this.parseRSS(await res.text())
  }

  async search (title, episode) {
    // Fetch first 2 pages and filter — Erai doesn't support query params
    const [page1, page2] = await Promise.all([this.fetchFeed(1), this.fetchFeed(2)])
    const all = [...page1, ...page2]

    return all.filter(r => {
      if (!this.matches(r.title, title)) return false
      if (episode != null) {
        const epStr = String(episode).padStart(2, '0')
        return r.title.includes(epStr) || r.title.includes(`- ${episode} `) || r.title.includes(`E${epStr}`)
      }
      return true
    })
  }

  async single ({ titles, episode }) {
    if (!titles?.length) return []
    return this.search(titles[0], episode)
  }

  async batch ({ titles }) {
    if (!titles?.length) return []
    const results = await this.fetchFeed(1)
    return results
      .filter(r => this.matches(r.title, titles[0]))
      .map(r => ({ ...r, type: 'batch' }))
  }

  async movie ({ titles }) {
    if (!titles?.length) return []
    return this.search(titles[0], undefined)
  }

  async test () {
    try {
      const res = await fetch(this.rss)
      return res.ok
    } catch {
      return false
    }
  }
}()
