import type { VercelRequest, VercelResponse } from '@vercel/node'

type Body = { prompt?: string }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' })
      return
    }
    const token = process.env.HF_TOKEN
    if (!token) {
      res.status(500).json({ error: 'Missing HF_TOKEN' })
      return
    }
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as Body
    const prompt = String(body?.prompt ?? '').slice(0, 20_000)
    if (!prompt.trim()) {
      res.status(400).json({ error: 'Missing prompt' })
      return
    }

    const upstream = await fetch(
      'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2',
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
          'user-agent': 'mission-control-dashboard/1.0',
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 256,
            temperature: 0.2,
            return_full_text: false,
          },
          options: { wait_for_model: true },
        }),
      },
    )

    if (!upstream.ok) {
      const text = await upstream.text()
      res.status(500).json({ error: text || `HF error (${upstream.status})` })
      return
    }

    const data = (await upstream.json()) as Array<{ generated_text?: string }>
    const answer = (data?.[0]?.generated_text ?? '').trim()
    res.setHeader('cache-control', 'no-store')
    res.status(200).json({ answer: answer || 'I only know dashboard data.' })
  } catch (err) {
    res.status(500).json({ error: (err as Error).message ?? 'Unknown error' })
  }
}

