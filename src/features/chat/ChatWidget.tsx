import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Spinner } from '../../components/ui'
import { useToasts } from '../../components/Toasts'
import { bumpArrayMax, readJson, writeJson } from '../../lib/storage'
import { useDashboard } from '../../state/dashboard'
import { askDashboardAssistant } from './api'

type ChatMsg = { role: 'user' | 'assistant'; content: string; ts: number }
const STORAGE_KEY = 'chat:messages'

function buildDashboardContext(d: ReturnType<typeof useDashboard>) {
  const pos = d.iss.positions[d.iss.positions.length - 1] ?? null
  const issSummary = {
    lat: pos?.lat ?? null,
    lon: pos?.lon ?? null,
    speedKmh: d.iss.speedKmh ?? null,
    nearestPlace: d.iss.nearestPlace ?? null,
    trackedPositions: d.iss.positions.length,
    astronautsCount: d.iss.astronauts.count,
    astronautNames: d.iss.astronauts.names.slice(0, 10),
    lastUpdated: pos ? new Date(pos.timestampMs).toISOString() : null,
  }
  const newsSummary = {
    totalArticles: d.news.articles.length,
    categories: Array.from(new Set(d.news.articles.map((a) => a.category))).sort(),
    topTitles: d.news.articles.slice(0, 10).map((a) => ({
      category: a.category,
      title: a.title,
      source: a.source,
      publishedAt: a.publishedAt,
    })),
  }
  return { issSummary, newsSummary }
}

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const { push } = useToasts()
  const dashboard = useDashboard()
  const [messages, setMessages] = useState<ChatMsg[]>(() => {
    const stored = readJson<ChatMsg[]>(STORAGE_KEY)
    return stored?.value ?? []
  })
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null)
  const inFlight = useRef<AbortController | null>(null)

  useEffect(() => {
    writeJson(STORAGE_KEY, messages, undefined)
  }, [messages])

  useEffect(() => {
    if (!open) return
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
    })
  }, [open, messages.length])

  const dashboardContext = useMemo(
    () => buildDashboardContext(dashboard),
    [dashboard],
  )

  const send = async () => {
    const text = input.trim()
    if (!text || typing) return
    setInput('')
    const userMsg: ChatMsg = { role: 'user', content: text, ts: Date.now() }
    setMessages((m) => bumpArrayMax([...m, userMsg], 30))

    if (inFlight.current) inFlight.current.abort()
    const ac = new AbortController()
    inFlight.current = ac

    setTyping(true)
    try {
      const prompt = `You are a dashboard assistant.

RULES (must follow):
- You can ONLY answer using the JSON dashboard data in DASHBOARD_DATA below.
- If the answer is not present in DASHBOARD_DATA, reply exactly: "I only know dashboard data."
- Do not use outside knowledge, web knowledge, or assumptions.
- Keep answers short and specific.

DASHBOARD_DATA (JSON):
${JSON.stringify(dashboardContext, null, 2)}

USER_QUESTION:
${text}
`
      const answer = await askDashboardAssistant(prompt, ac.signal)
      const assistantMsg: ChatMsg = {
        role: 'assistant',
        content: answer,
        ts: Date.now(),
      }
      setMessages((m) => bumpArrayMax([...m, assistantMsg], 30))
    } catch (err) {
      push((err as Error).message ?? 'Chat error', 'error')
      const assistantMsg: ChatMsg = {
        role: 'assistant',
        content: 'I only know dashboard data.',
        ts: Date.now(),
      }
      setMessages((m) => bumpArrayMax([...m, assistantMsg], 30))
    } finally {
      setTyping(false)
    }
  }

  const clear = () => {
    setMessages([])
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <>
      <div className="fixed bottom-5 right-5 z-[900]">
        <Button onClick={() => setOpen((v) => !v)}>{open ? 'Close' : 'AI Assistant'}</Button>
      </div>
      {open ? (
        <div className="fixed bottom-20 right-5 z-[900] w-[min(380px,calc(100vw-2.5rem))] rounded-2xl border bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between border-b px-4 py-3 dark:border-zinc-800">
            <div className="text-sm font-semibold">AI Assistant</div>
            <div className="flex items-center gap-2">
              <button
                className="text-xs text-zinc-600 hover:underline dark:text-zinc-300"
                onClick={clear}
                type="button"
              >
                Clear
              </button>
              <button
                className="text-xs text-zinc-600 hover:underline dark:text-zinc-300"
                onClick={() => setOpen(false)}
                type="button"
              >
                Close
              </button>
            </div>
          </div>
          <div
            ref={listRef}
            className="h-[280px] overflow-auto px-3 py-3 text-sm"
          >
            {messages.length ? (
              <div className="space-y-2">
                {messages.map((m, idx) => (
                  <div
                    key={`${m.ts}-${idx}`}
                    className={
                      m.role === 'user'
                        ? 'ml-auto w-fit max-w-[85%] rounded-2xl bg-indigo-600 px-3 py-2 text-white'
                        : 'mr-auto w-fit max-w-[85%] rounded-2xl border bg-zinc-50 px-3 py-2 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-50'
                    }
                  >
                    {m.content}
                  </div>
                ))}
                {typing ? (
                  <div className="mr-auto inline-flex items-center gap-2 rounded-2xl border bg-zinc-50 px-3 py-2 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-200">
                    <Spinner /> Assistant is typing…
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="text-sm text-zinc-600 dark:text-zinc-300">
                Ask about ISS location/speed, astronaut count, or the loaded news.
              </div>
            )}
          </div>
          <div className="border-t p-3 dark:border-zinc-800">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void send()
                }}
                placeholder="Ask from dashboard data only"
                className="flex-1 rounded-xl border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900"
              />
              <Button onClick={() => void send()} disabled={typing}>
                Send
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

