import type { VercelRequest, VercelResponse } from '@vercel/node'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const upstream = await fetch('http://api.open-notify.org/iss-now.json', {
      headers: { 'user-agent': 'mission-control-dashboard/1.0' },
    })
    const text = await upstream.text()
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', 'no-store')
    res.status(upstream.status).send(text)
  } catch (err) {
    res.status(500).json({ error: (err as Error).message ?? 'Unknown error' })
  }
}

