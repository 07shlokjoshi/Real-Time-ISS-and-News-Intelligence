type ChatResponse = { answer: string }

function isProd() {
  return !import.meta.env.DEV
}

export async function askDashboardAssistant(prompt: string, signal?: AbortSignal) {
  if (isProd()) {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt }),
      signal,
    })
    if (!res.ok) throw new Error(`Chat failed (${res.status})`)
    const data = (await res.json()) as ChatResponse
    return data.answer
  }

  const token = import.meta.env.VITE_HF_TOKEN as string | undefined
  if (!token) {
    throw new Error('Missing VITE_HF_TOKEN for local dev.')
  }
  const res = await fetch(
    'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2',
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { max_new_tokens: 256, temperature: 0.2, return_full_text: false },
        options: { wait_for_model: true },
      }),
      signal,
    },
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Chat failed (${res.status})`)
  }
  const data = (await res.json()) as Array<{ generated_text?: string }>
  const answer = data?.[0]?.generated_text ?? ''
  if (!answer) throw new Error('Empty model response')
  return answer.trim()
}

