/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react'
import { createContext, useContext, useMemo, useState } from 'react'

export type IssPosition = {
  lat: number
  lon: number
  timestampMs: number
}

export type IssState = {
  positions: IssPosition[]
  speedKmh: number | null
  nearestPlace: string | null
  astronauts: { count: number; names: string[] }
  lastUpdatedMs: number | null
  error: string | null
}

export type NewsArticle = {
  id: string
  category: string
  title: string
  description: string
  source: string
  author: string | null
  publishedAt: string
  url: string
  imageUrl: string | null
}

export type NewsState = {
  articles: NewsArticle[]
  lastUpdatedMs: number | null
  error: string | null
  loading: boolean
  categoryFilter: string | null
}

type DashboardState = {
  iss: IssState
  setIss: React.Dispatch<React.SetStateAction<IssState>>
  issSpeedHistory: { t: number; speedKmh: number }[]
  setIssSpeedHistory: React.Dispatch<
    React.SetStateAction<{ t: number; speedKmh: number }[]>
  >
  news: NewsState
  setNews: React.Dispatch<React.SetStateAction<NewsState>>
}

const DashboardContext = createContext<DashboardState | null>(null)

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [iss, setIss] = useState<IssState>({
    positions: [],
    speedKmh: null,
    nearestPlace: null,
    astronauts: { count: 0, names: [] },
    lastUpdatedMs: null,
    error: null,
  })
  const [issSpeedHistory, setIssSpeedHistory] = useState<
    { t: number; speedKmh: number }[]
  >([])
  const [news, setNews] = useState<NewsState>({
    articles: [],
    lastUpdatedMs: null,
    error: null,
    loading: false,
    categoryFilter: null,
  })

  const value = useMemo(
    () => ({
      iss,
      setIss,
      issSpeedHistory,
      setIssSpeedHistory,
      news,
      setNews,
    }),
    [iss, issSpeedHistory, news],
  )

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  )
}

export function useDashboard() {
  const ctx = useContext(DashboardContext)
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider')
  return ctx
}

