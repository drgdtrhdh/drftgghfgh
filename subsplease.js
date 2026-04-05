export default new class SubsPlease {
  base = 'https://subsplease.org/api/'

  map (data) {
    const results = []
    for (const key in data) {
      const item = data[key]
      if (!item.downloads?.length) continue

      for (const dl of item.downloads) {
        const hash = dl.magnet?.match(/btih:([a-fA-F0-9]{40})/i)?.[1]?.toLowerCase()
        if (!hash) continue

        results.push({
          title: `[SubsPlease] ${item.show} - ${String(item.episode).padStart(2, '0')} (${dl.res}p)`,
          link: dl.magnet,
          hash,
          seeders: 0,
          leechers: 0,
          downloads: 0,
          size: 0,
          date: item.release_date ? new Date(item.release_date) : new Date(),
          verified: true,
          type: 'alt',
          accuracy: 'high'
        })
      }
    }
    return results
  }

  async single ({ titles, episode }) {
    if (!titles?.length) return []
    const query = titles[0] + (episode != null ? ` ${episode}` : '')
    const url = `${this.base}?f=search&tz=America/New_York&s=${encodeURIComponent(query)}`
    const res = await fetch(url)
    if (!res.ok) return []
    const data = await res.json()
    if (!data || typeof data !== 'object') return []
    return this.map(data)
  }

  batch = this.single
  movie = this.single

  async test () {
    try {
      const res = await fetch(`${this.base}?f=search&tz=America/New_York&s=One+Piece`)
      return res.ok
    } catch {
      return false
    }
  }
}()
