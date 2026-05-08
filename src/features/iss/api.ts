type IssNowResponse = {
  message: string
  timestamp: number
  iss_position: { latitude: string; longitude: string }
}

type AstrosResponse = {
  message: string
  number: number
  people: { name: string; craft: string }[]
}

function isProdHttps() {
  return !import.meta.env.DEV && window.location.protocol === 'https:'
}

function issNowUrl() {
  return isProdHttps()
    ? '/api/iss-now'
    : 'http://api.open-notify.org/iss-now.json'
}

function astrosUrl() {
  return isProdHttps()
    ? '/api/astros'
    : 'http://api.open-notify.org/astros.json'
}

export async function fetchIssNow(signal?: AbortSignal) {
  const res = await fetch(issNowUrl(), { signal })
  if (!res.ok) throw new Error(`ISS fetch failed (${res.status})`)
  const data = (await res.json()) as IssNowResponse
  const lat = Number(data.iss_position.latitude)
  const lon = Number(data.iss_position.longitude)
  const timestampMs = data.timestamp * 1000
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('Invalid ISS coordinates')
  }
  return { lat, lon, timestampMs }
}

export async function fetchAstros(signal?: AbortSignal) {
  const res = await fetch(astrosUrl(), { signal })
  if (!res.ok) throw new Error(`Astronauts fetch failed (${res.status})`)
  const data = (await res.json()) as AstrosResponse
  const names = Array.isArray(data.people) ? data.people.map((p) => p.name) : []
  return { count: data.number ?? names.length, names }
}

export async function reverseGeocode(lat: number, lon: number, signal?: AbortSignal) {
  // In production (HTTPS) we use our serverless endpoint to avoid client-side rate limits/CORS.
  // In local dev, call Nominatim directly since `/api/*` routes don't exist on the Vite dev server.
  const url = import.meta.env.DEV
    ? `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat,
      )}&lon=${encodeURIComponent(lon)}&zoom=5&addressdetails=1`
    : `/api/reverse-geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`

  const res = await fetch(url, {
    signal,
    headers: import.meta.env.DEV ? { accept: 'application/json' } : undefined,
  })
  if (!res.ok) throw new Error(`Reverse geocode failed (${res.status})`)

  if (import.meta.env.DEV) {
    const data = (await res.json()) as {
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
    return name
  }

  const data = (await res.json()) as { name?: string }
  return data.name ?? null
}

