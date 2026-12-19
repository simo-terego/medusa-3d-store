"use client"

/** Browser client for LAMSA Node-power APIs (live, instant search, recs). */
const BACKEND =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export function liveHeaders(): Record<string, string> {
  return PUBLISHABLE_KEY ? { "x-publishable-api-key": PUBLISHABLE_KEY } : {}
}

export async function liveFetch<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BACKEND}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...liveHeaders(), ...(init?.headers || {}) },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export function sessionId(): string {
  try {
    let id = sessionStorage.getItem("lamsa_session")
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36)
      sessionStorage.setItem("lamsa_session", id)
    }
    return id
  } catch {
    return "anon"
  }
}

export function rememberViewed(productId: string) {
  try {
    const raw = JSON.parse(localStorage.getItem("lamsa_viewed") || "[]") as string[]
    const next = [productId, ...raw.filter((x) => x !== productId)].slice(0, 8)
    localStorage.setItem("lamsa_viewed", JSON.stringify(next))
  } catch { /* private mode */ }
}

export function viewedIds(): string[] {
  try {
    return JSON.parse(localStorage.getItem("lamsa_viewed") || "[]")
  } catch {
    return []
  }
}

export function feedUrl(): string {
  const key = PUBLISHABLE_KEY ? `?publishable_key=${encodeURIComponent(PUBLISHABLE_KEY)}` : ""
  return `${BACKEND}/store/live/feed${key}`
}

export type LiveProduct = {
  id: string
  title: string
  handle: string
  thumbnail: string | null
  price_mad: number | null
  free_shipping: boolean
}
