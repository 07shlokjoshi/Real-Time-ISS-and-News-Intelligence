import { readJson, writeJson } from '../../lib/storage'
import type { NewsArticle } from '../../state/dashboard'

type NewsApiResponse = {
  status: 'ok' | 'error'
  totalResults?: number
  articles?: Array<{
    source?: { id?: string | null; name?: string }
    author?: string | null
    title?: string
    description?: string | null
    url?: string
    urlToImage?: string | null
    publishedAt?: string
  }>
  code?: string
  message?: string
}

type SpaceflightResponse = {
  results: Array<{
    id: number
    title: string
    summary?: string
    url: string
    image_url?: string | null
    news_site?: string
    published_at?: string
  }>
}

const CACHE_TTL_MS = 15 * 60_000

function isProd() {
  return !import.meta.env.DEV
}

function upstreamUrl(category: string) {
  if (isProd()) {
    return `/api/news?category=${encodeURIComponent(category)}`
  }
  const key = import.meta.env.VITE_NEWS_API_KEY as string | undefined
  const base = '/newsapi/v2/top-headlines'
  const params = new URLSearchParams({
    category,
    pageSize: '5',
    language: 'en',
    country: 'us',
  })
  if (key) params.set('apiKey', key)
  return `${base}?${params.toString()}`
}

function cacheKey(category: string) {
  return `news:${category}`
}

function normalize(category: string, a: NonNullable<NewsApiResponse['articles']>[number]): NewsArticle | null {
  const url = a.url ?? ''
  if (!url) return null
  return {
    id: url,
    category,
    title: a.title ?? 'Untitled',
    description: a.description ?? '',
    source: a.source?.name ?? 'Unknown',
    author: a.author ?? null,
    publishedAt: a.publishedAt ?? new Date().toISOString(),
    url,
    imageUrl: a.urlToImage ?? null,
  }
}

function normalizeSpaceflight(category: string, a: SpaceflightResponse['results'][number]): NewsArticle | null {
  if (!a.url) return null
  return {
    id: `spaceflight:${a.id}`,
    category,
    title: a.title ?? 'Untitled',
    description: a.summary ?? '',
    source: a.news_site ?? 'Spaceflight News',
    author: null,
    publishedAt: a.published_at ?? new Date().toISOString(),
    url: a.url,
    imageUrl: a.image_url ?? null,
  }
}

async function fetchSpaceflightFallback(category: string, signal?: AbortSignal) {
  // No-key fallback API to keep the dashboard working if NewsAPI is blocked/rate-limited.
  const q = category === 'technology' ? 'technology' : 'science'
  const url = `https://api.spaceflightnewsapi.net/v4/articles/?limit=5&search=${encodeURIComponent(
    q,
  )}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Fallback news failed (${res.status})`)
  const data = (await res.json()) as SpaceflightResponse
  return (data.results ?? [])
    .map((a) => normalizeSpaceflight(category, a))
    .filter((x): x is NewsArticle => Boolean(x))
    .slice(0, 5)
}

export async function fetchNewsCategory(category: string, signal?: AbortSignal) {
  const cached = readJson<NewsArticle[]>(cacheKey(category))
  if (cached) return { articles: cached.value, fromCache: true }

  try {
    const res = await fetch(upstreamUrl(category), { signal })
    if (!res.ok) throw new Error(`News fetch failed (${res.status})`)
    const data = (await res.json()) as NewsApiResponse
    if (data.status !== 'ok') throw new Error(data.message || 'News API error')
    const articles = (data.articles ?? [])
      .map((a) => normalize(category, a))
      .filter((x): x is NewsArticle => Boolean(x))
      .slice(0, 5)
    writeJson(cacheKey(category), articles, CACHE_TTL_MS)
    return { articles, fromCache: false }
  } catch {
    // Fallback: always show some fresh news.
    const articles = await fetchSpaceflightFallback(category, signal)
    writeJson(cacheKey(category), articles, CACHE_TTL_MS)
    return { articles, fromCache: false }
  }
}

export function clearNewsCache(category: string) {
  localStorage.removeItem(cacheKey(category))
}

