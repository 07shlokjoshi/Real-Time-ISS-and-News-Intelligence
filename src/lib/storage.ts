type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue }

export type StoredWithMeta<T> = {
  value: T
  storedAt: number
  expiresAt?: number
}

export function readJson<T extends JsonValue>(
  key: string,
): StoredWithMeta<T> | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredWithMeta<T>
    if (!parsed || typeof parsed !== 'object') return null
    if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
      localStorage.removeItem(key)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function writeJson<T extends JsonValue>(
  key: string,
  value: T,
  ttlMs?: number,
) {
  const stored: StoredWithMeta<T> = {
    value,
    storedAt: Date.now(),
    expiresAt: ttlMs ? Date.now() + ttlMs : undefined,
  }
  localStorage.setItem(key, JSON.stringify(stored))
}

export function bumpArrayMax<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items
  return items.slice(items.length - max)
}

