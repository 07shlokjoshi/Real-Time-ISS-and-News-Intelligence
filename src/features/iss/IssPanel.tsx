import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet'
import L from 'leaflet'
import { Card, Button, Spinner } from '../../components/ui'
import { useToasts } from '../../components/Toasts'
import { haversineDistanceKm, speedKmH } from '../../lib/haversine'
import { bumpArrayMax } from '../../lib/storage'
import { useDashboard } from '../../state/dashboard'
import { fetchAstros, fetchIssNow, reverseGeocode } from './api'

const issIcon = L.divIcon({
  className: 'iss-div-icon',
  html: '<div class="iss-marker" aria-hidden="true"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

export function IssPanel() {
  const { iss, setIss, issSpeedHistory, setIssSpeedHistory } = useDashboard()
  const { push } = useToasts()
  const [autoRefresh, setAutoRefresh] = useState(true)
  const inFlight = useRef<AbortController | null>(null)

  const current = iss.positions[iss.positions.length - 1] ?? null
  const path = useMemo(
    () => iss.positions.map((p) => [p.lat, p.lon] as [number, number]),
    [iss.positions],
  )

  const refreshNow = async () => {
    if (inFlight.current) inFlight.current.abort()
    const ac = new AbortController()
    inFlight.current = ac
    try {
      const next = await fetchIssNow(ac.signal)
      setIss((prev) => {
        const prevPos = prev.positions[prev.positions.length - 1] ?? null
        const positions = bumpArrayMax([...prev.positions, next], 15)
        let speedKmh: number | null = prev.speedKmh

        if (prevPos) {
          const distKm = haversineDistanceKm(
            { lat: prevPos.lat, lon: prevPos.lon },
            { lat: next.lat, lon: next.lon },
          )
          const elapsedS = (next.timestampMs - prevPos.timestampMs) / 1000
          const s = speedKmH(distKm, elapsedS)
          speedKmh = Number.isFinite(s) ? s : 0
        }

        return {
          ...prev,
          positions,
          speedKmh,
          lastUpdatedMs: Date.now(),
          error: null,
        }
      })
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      setIss((p) => ({ ...p, error: (err as Error).message ?? 'ISS error' }))
      push('Failed to refresh ISS data.', 'error')
    }
  }

  useEffect(() => {
    void refreshNow()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!autoRefresh) return
    const id = window.setInterval(() => void refreshNow(), 15_000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh])

  useEffect(() => {
    if (!current) return
    const lastSpeed = iss.speedKmh
    if (lastSpeed == null) return
    const t = current.timestampMs
    setIssSpeedHistory((h) =>
      bumpArrayMax([...h, { t, speedKmh: lastSpeed }], 30),
    )
  }, [current, iss.speedKmh, setIssSpeedHistory])

  useEffect(() => {
    const ac = new AbortController()
    const load = async () => {
      try {
        const data = await fetchAstros(ac.signal)
        setIss((p) => ({ ...p, astronauts: data }))
      } catch {
        // non-blocking
      }
    }
    void load()
    const id = window.setInterval(() => void load(), 5 * 60_000)
    return () => {
      ac.abort()
      window.clearInterval(id)
    }
  }, [setIss])

  useEffect(() => {
    if (!current) return
    const ac = new AbortController()
    const id = window.setTimeout(async () => {
      try {
        const name = await reverseGeocode(current.lat, current.lon, ac.signal)
        setIss((p) => ({ ...p, nearestPlace: name }))
      } catch {
        // ignore
      }
    }, 600)
    return () => {
      window.clearTimeout(id)
      ac.abort()
    }
  }, [current, setIss])

  const speedText =
    iss.speedKmh == null ? '—' : `${iss.speedKmh.toFixed(2)} km/h`

  const headerRight = (
    <div className="flex items-center gap-2">
      <Button variant="secondary" onClick={() => void refreshNow()}>
        Refresh Now
      </Button>
      <Button
        variant={autoRefresh ? 'primary' : 'secondary'}
        onClick={() => setAutoRefresh((v) => !v)}
      >
        Auto-Refresh: {autoRefresh ? 'ON' : 'OFF'}
      </Button>
    </div>
  )

  return (
    <Card title="ISS Live Tracking" right={headerRight}>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="rounded-xl border bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/40">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            Latitude / Longitude
          </div>
          <div className="mt-1 text-sm font-semibold">
            {current ? (
              <span>
                {current.lat.toFixed(3)}, {current.lon.toFixed(3)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <Spinner /> Loading
              </span>
            )}
          </div>
        </div>
        <div className="rounded-xl border bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/40">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Speed</div>
          <div className="mt-1 text-sm font-semibold">{speedText}</div>
        </div>
        <div className="rounded-xl border bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/40">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            Nearest Place
          </div>
          <div className="mt-1 text-sm font-semibold">
            {iss.nearestPlace ?? '—'}
          </div>
        </div>
        <div className="rounded-xl border bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/40">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            Tracked Positions
          </div>
          <div className="mt-1 text-sm font-semibold">{iss.positions.length}</div>
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl border dark:border-zinc-800">
        <div className="h-[320px] w-full">
          <MapContainer
            center={
              current ? ([current.lat, current.lon] as [number, number]) : ([0, 0] as [number, number])
            }
            zoom={current ? 3 : 2}
            scrollWheelZoom
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {path.length >= 2 ? (
              <Polyline pathOptions={{ color: '#ef4444', weight: 3 }} positions={path} />
            ) : null}
            {current ? (
              <Marker position={[current.lat, current.lon]} icon={issIcon}>
                <Popup>
                  <div className="text-sm">
                    <div className="font-semibold">ISS Current Position</div>
                    <div>
                      {current.lat.toFixed(3)}, {current.lon.toFixed(3)}
                    </div>
                    <div>{iss.nearestPlace ?? 'Over ocean / remote area'}</div>
                  </div>
                </Popup>
              </Marker>
            ) : null}
          </MapContainer>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-2xl border p-3 dark:border-zinc-800">
          <div className="text-sm font-semibold">People in Space Right Now</div>
          <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            Total: <span className="font-semibold">{iss.astronauts.count}</span>
          </div>
          {iss.astronauts.names.length ? (
            <ul className="mt-2 list-disc pl-5 text-sm text-zinc-700 dark:text-zinc-200">
              {iss.astronauts.names.slice(0, 12).map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          ) : (
            <div className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Names unavailable.
            </div>
          )}
        </div>

        <div className="rounded-2xl border p-3 dark:border-zinc-800">
          <div className="text-sm font-semibold">Status</div>
          <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
            {iss.error ? (
              <span className="text-rose-600 dark:text-rose-300">
                {iss.error}
              </span>
            ) : current ? (
              <span>
                Updated {new Date(current.timestampMs).toLocaleTimeString()} •{' '}
                Speed samples: {issSpeedHistory.length}/30
              </span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <Spinner /> Fetching…
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}

