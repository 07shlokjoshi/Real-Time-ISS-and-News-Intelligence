import { useEffect, useMemo, useRef, useState } from 'react'
import { Card, Button, Spinner } from '../../components/ui'
import { useToasts } from '../../components/Toasts'
import { bumpArrayMax } from '../../lib/storage'
import { useDashboard, type NewsArticle } from '../../state/dashboard'
import { clearNewsCache, fetchNewsCategory } from './api'

const CATEGORIES = ['science', 'technology'] as const

type SortMode = 'date' | 'source'

function sortArticles(items: NewsArticle[], mode: SortMode) {
  const sorted = [...items]
  if (mode === 'source') {
    sorted.sort((a, b) => a.source.localeCompare(b.source))
    return sorted
  }
  sorted.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
  return sorted
}

function ArticleRow({ a }: { a: NewsArticle }) {
  return (
    <div className="flex gap-3 rounded-xl border bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
        {a.imageUrl ? (
          <img
            src={a.imageUrl}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-200">
            {a.category}
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {new Date(a.publishedAt).toLocaleString()}
          </span>
        </div>
        <div className="mt-1 truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          {a.title}
        </div>
        <div className="mt-0.5 max-h-10 overflow-hidden text-xs text-zinc-600 dark:text-zinc-300">
          {a.description || 'No description available.'}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span>
            Source: <span className="font-medium">{a.source}</span>
          </span>
          {a.author ? (
            <span>
              Author: <span className="font-medium">{a.author}</span>
            </span>
          ) : null}
          <a
            href={a.url}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center rounded-lg border px-2 py-1 text-xs font-medium text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-50 dark:hover:bg-zinc-800"
          >
            Read More
          </a>
        </div>
      </div>
    </div>
  )
}

export function NewsPanel() {
  const { news, setNews } = useDashboard()
  const { push } = useToasts()
  const [query, setQuery] = useState('')
  const [sortMode, setSortMode] = useState<SortMode>('date')
  const inFlight = useRef<AbortController | null>(null)

  const load = async (opts?: { category?: string; force?: boolean }) => {
    const category = opts?.category ?? null
    const force = Boolean(opts?.force)
    if (inFlight.current) inFlight.current.abort()
    const ac = new AbortController()
    inFlight.current = ac

    setNews((p) => ({ ...p, loading: true, error: null }))
    try {
      const cats = category ? [category] : [...CATEGORIES]
      if (force) cats.forEach((c) => clearNewsCache(c))

      const results = await Promise.all(
        cats.map(async (c) => fetchNewsCategory(c, ac.signal)),
      )
      const nextArticles = results.flatMap((r) => r.articles)

      setNews((prev) => {
        const merged =
          category == null
            ? nextArticles
            : bumpArrayMax(
                [
                  ...prev.articles.filter((a) => a.category !== category),
                  ...nextArticles,
                ],
                50,
              )
        return {
          ...prev,
          articles: merged,
          lastUpdatedMs: Date.now(),
          loading: false,
          error: null,
        }
      })
      push('News refreshed.', 'success')
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      setNews((p) => ({
        ...p,
        loading: false,
        error: (err as Error).message ?? 'News error',
      }))
      push('Failed to refresh news.', 'error')
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const visibleArticles = useMemo(() => {
    const q = query.trim().toLowerCase()
    let items = news.articles
    if (news.categoryFilter) {
      items = items.filter((a) => a.category === news.categoryFilter)
    }
    if (q) {
      items = items.filter((a) => {
        return (
          a.title.toLowerCase().includes(q) ||
          a.source.toLowerCase().includes(q) ||
          (a.author ?? '').toLowerCase().includes(q)
        )
      })
    }
    return sortArticles(items, sortMode)
  }, [news.articles, news.categoryFilter, query, sortMode])

  const headerRight = (
    <div className="flex items-center gap-2">
      <Button variant="secondary" onClick={() => void load({ force: true })}>
        Refresh All
      </Button>
    </div>
  )

  return (
    <Card title="Breaking News" right={headerRight}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, source, author…"
            className="w-full rounded-xl border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900"
          />
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="rounded-xl border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <option value="date">Sort by Date</option>
            <option value="source">Sort by Source</option>
          </select>
        </div>

        {news.categoryFilter ? (
          <div className="flex items-center justify-between rounded-xl border bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950/40">
            <div>
              Filtering by category:{' '}
              <span className="font-semibold">{news.categoryFilter}</span>
            </div>
            <Button
              variant="ghost"
              onClick={() => setNews((p) => ({ ...p, categoryFilter: null }))}
            >
              Clear filter
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => (
            <Button
              key={c}
              variant="secondary"
              onClick={() => void load({ category: c, force: true })}
            >
              Refresh {c}
            </Button>
          ))}
          <div className="ml-auto text-xs text-zinc-500 dark:text-zinc-400">
            {news.loading ? (
              <span className="inline-flex items-center gap-2">
                <Spinner /> Loading…
              </span>
            ) : news.lastUpdatedMs ? (
              <span>
                Updated {new Date(news.lastUpdatedMs).toLocaleTimeString()} •{' '}
                Showing {visibleArticles.length} / {news.articles.length}
              </span>
            ) : (
              <span>—</span>
            )}
          </div>
        </div>

        {news.error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
            <div className="font-semibold">Error</div>
            <div className="mt-1">{news.error}</div>
            <div className="mt-2">
              <Button onClick={() => void load({ force: true })}>Retry</Button>
            </div>
          </div>
        ) : null}

        <div className="space-y-2">
          {visibleArticles.length ? (
            visibleArticles.map((a) => <ArticleRow key={a.id} a={a} />)
          ) : news.loading ? (
            <div className="rounded-xl border bg-white p-3 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              Loading articles…
            </div>
          ) : (
            <div className="rounded-xl border bg-white p-3 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              No articles found.
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

