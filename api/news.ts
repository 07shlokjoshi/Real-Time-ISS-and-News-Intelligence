import type { VercelRequest, VercelResponse } from '@vercel/node'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const apiKey = process.env.NEWS_API_KEY
    if (!apiKey) {
      res.status(500).json({ status: 'error', message: 'Missing NEWS_API_KEY' })
      return
    }
    const category = String(req.query.category ?? 'general')
    const url = new URL('https://newsapi.org/v2/top-headlines')
    url.searchParams.set('country', 'us')
    url.searchParams.set('language', 'en')
    url.searchParams.set('pageSize', '5')
    url.searchParams.set('category', category)
    url.searchParams.set('apiKey', apiKey)

    const upstream = await fetch(url.toString(), {
      headers: { 'user-agent': 'mission-control-dashboard/1.0' },
    })
    const text = await upstream.text()
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', 'no-store')
    res.status(upstream.status).send(text)
  } catch (err) {
    res.status(500).json({ status: 'error', message: (err as Error).message })
  }
}

