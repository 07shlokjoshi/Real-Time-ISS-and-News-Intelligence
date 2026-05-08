import type { VercelRequest, VercelResponse } from '@vercel/node'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const lat = String(req.query.lat ?? '')
    const lon = String(req.query.lon ?? '')
    if (!lat || !lon) {
      res.status(400).json({ error: 'Missing lat/lon' })
      return
    }

    const url = new URL('https://nominatim.openstreetmap.org/reverse')
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('lat', lat)
    url.searchParams.set('lon', lon)
    url.searchParams.set('zoom', '5')
    url.searchParams.set('addressdetails', '1')

    const upstream = await fetch(url.toString(), {
      headers: {
        'user-agent': 'mission-control-dashboard/1.0',
        accept: 'application/json',
      },
    })
    if (!upstream.ok) {
      const text = await upstream.text()
      res.status(upstream.status).json({ error: text })
      return
    }
    const data = (await upstream.json()) as {
      name?: string
      display_name?: string
      address?: Record<string, string>
    }

    const addr = data.address ?? {}
    const name =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.state ||
      addr.country ||
      data.name ||
      data.display_name ||
      null

    res.setHeader('cache-control', 'public, max-age=60')
    res.status(200).json({ name })
  } catch (err) {
    res.status(500).json({ error: (err as Error).message ?? 'Unknown error' })
  }
}

