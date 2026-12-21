/**
 * LAMSA Node power: in-memory realtime engine (no extra tables, light).
 * - Live visitors via heartbeat sessions
 * - Product view tracking + trending
 * - Search analytics
 * - SSE event bus (new orders, activity)
 * - Fuzzy instant-search scoring (Arabic + French + English, typo tolerant)
 * State lives on globalThis so dev HMR does not reset it.
 */

export type LiveEvent = {
  id: number
  type: "order" | "view" | "search" | "cart"
  city?: string
  product_title?: string
  handle?: string
  at: number
}

type Session = { last: number; path: string; product_id?: string }
type ViewStat = { count: number; last: number; title: string; handle: string; thumbnail?: string | null }

type State = {
  startedAt: number
  sessions: Map<string, Session>
  views: Map<string, ViewStat>
  searches: Map<string, { count: number; last: number }>
  events: LiveEvent[]
  listeners: Set<(e: LiveEvent) => void>
  seq: number
  cacheHits: number
  cacheMisses: number
  indexBuiltAt: number
  indexSize: number
  api: { route: string; ms: number; at: number }[]
  powerLog: { kind: string; label: string; detail: string; at: number; ms?: number }[]
  workflows: { name: string; order_id?: string; steps: string[]; ms: number; at: number }[]
  jobs: { name: string; detail: string; at: number; ms: number }[]
  recsServed: number
  searchesServed: number
}

const g = globalThis as any
const state: State =
  g.__lamsaNodePower ||
  (g.__lamsaNodePower = {
    startedAt: Date.now(),
    sessions: new Map(),
    views: new Map(),
    searches: new Map(),
    events: [],
    listeners: new Set(),
    seq: 0,
    cacheHits: 0,
    cacheMisses: 0,
    indexBuiltAt: 0,
    indexSize: 0,
    api: [], powerLog: [], workflows: [], jobs: [], recsServed: 0, searchesServed: 0,
  })

state.api ??= []; state.powerLog ??= []; state.workflows ??= []; state.jobs ??= []
state.recsServed ??= 0; state.searchesServed ??= 0
const SESSION_TTL = 45_000

export function heartbeat(sessionId: string, path: string, product?: { id: string; title: string; handle: string; thumbnail?: string | null }) {
  const now = Date.now()
  const isNewView = product && state.sessions.get(sessionId)?.product_id !== product.id
  state.sessions.set(sessionId, { last: now, path, product_id: product?.id })
  if (product && isNewView) {
    const v = state.views.get(product.id) || { count: 0, last: 0, title: product.title, handle: product.handle, thumbnail: product.thumbnail }
    v.count++
    v.last = now
    v.title = product.title
    v.handle = product.handle
    if (product.thumbnail) v.thumbnail = product.thumbnail
    state.views.set(product.id, v)
  }
  prune(now)
  return {
    viewers: state.sessions.size,
    product_viewers: product
      ? [...state.sessions.values()].filter((s) => s.product_id === product.id).length
      : 0,
    product_views: product ? state.views.get(product.id)?.count || 0 : 0,
  }
}

function prune(now = Date.now()) {
  for (const [id, s] of state.sessions) if (now - s.last > SESSION_TTL) state.sessions.delete(id)
}

export function pushEvent(e: Omit<LiveEvent, "id" | "at"> & { at?: number }) {
  const event: LiveEvent = { ...e, id: ++state.seq, at: e.at || Date.now() }
  state.events.unshift(event)
  state.events = state.events.slice(0, 50)
  for (const fn of state.listeners) {
    try { fn(event) } catch { /* listener gone */ }
  }
  return event
}

export function subscribe(fn: (e: LiveEvent) => void) {
  state.listeners.add(fn)
  return () => state.listeners.delete(fn)
}

export function recentEvents(limit = 10) {
  return state.events.slice(0, limit)
}

export function recordSearch(q: string, results: number) {
  const key = q.trim().toLowerCase()
  if (!key) return
  const s = state.searches.get(key) || { count: 0, last: 0 }
  s.count++
  s.last = Date.now()
  state.searches.set(key, s)
  if (results > 0) pushEvent({ type: "search" })
}

export function noteCache(hit: boolean, indexSize?: number) {
  if (hit) state.cacheHits++
  else {
    state.cacheMisses++
    state.indexBuiltAt = Date.now()
    if (indexSize != null) state.indexSize = indexSize
  }
}

export function liveStats() {
  prune()
  const mem = process.memoryUsage()
  return {
    viewers_now: state.sessions.size,
    pages_now: [...new Set([...state.sessions.values()].map((s) => s.path))].slice(0, 10),
    total_views: [...state.views.values()].reduce((a, v) => a + v.count, 0),
    top_viewed: [...state.views.entries()]
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    top_searches: [...state.searches.entries()]
      .map(([q, s]) => ({ q, ...s }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    recent_events: recentEvents(15),
    server: {
      node: process.version,
      uptime_s: Math.round((Date.now() - state.startedAt) / 1000),
      process_uptime_s: Math.round(process.uptime()),
      memory_mb: Math.round(mem.rss / 1024 / 1024),
      heap_mb: Math.round(mem.heapUsed / 1024 / 1024),
      search_index_size: state.indexSize,
      search_cache_hits: state.cacheHits,
      search_cache_misses: state.cacheMisses,
      sse_listeners: state.listeners.size,
    },
  }
}

/** Normalize Arabic/French/English for matching: accents, ة/ه, ي/ى, tatweel, case. */
export function normalizeText(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/ـ/g, "")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/إ|أ|آ/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^a-z0-9؀-ۿ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function levenshtein(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i)
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0]
    dp[0] = j
    for (let i = 1; i <= a.length; i++) {
      const tmp = dp[i]
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return dp[a.length]
}

/** Score a product haystack against a query. Higher is better, 0 = no match. */
export function fuzzyScore(query: string, haystack: string): number {
  const q = normalizeText(query)
  const h = normalizeText(haystack)
  if (!q || !h) return 0
  if (h === q) return 100
  if (h.startsWith(q)) return 90
  if (h.includes(q)) return 75
  const qTokens = q.split(" ").filter(Boolean)
  const hTokens = h.split(" ").filter(Boolean)
  let score = 0
  for (const qt of qTokens) {
    let best = 0
    for (const ht of hTokens) {
      if (ht === qt) best = Math.max(best, 30)
      else if (ht.startsWith(qt) || qt.startsWith(ht)) best = Math.max(best, 22)
      else if (ht.includes(qt)) best = Math.max(best, 16)
      else if (qt.length >= 4 && levenshtein(qt, ht, 2) <= (qt.length >= 7 ? 2 : 1)) best = Math.max(best, 12)
    }
    if (best === 0) return 0 // every query word must match something
    score += best
  }
  return score
}

/** Medusa power telemetry: real measured timings + event/workflow/job logs. */
export function recordApi(route: string, ms: number) {
  state.api.unshift({ route, ms: Math.round(ms), at: Date.now() })
  state.api = state.api.slice(0, 200)
}
export function powerLog(kind: string, label: string, detail = "", ms?: number) {
  state.powerLog.unshift({ kind, label, detail, at: Date.now(), ms })
  state.powerLog = state.powerLog.slice(0, 100)
}
export function recordWorkflow(name: string, steps: string[], ms: number, order_id?: string) {
  state.workflows.unshift({ name, steps, ms: Math.round(ms), at: Date.now(), order_id })
  state.workflows = state.workflows.slice(0, 30)
  powerLog("workflow", name, steps.join(" ← "), Math.round(ms))
}
export function recordJob(name: string, detail: string, ms: number) {
  state.jobs.unshift({ name, detail, at: Date.now(), ms: Math.round(ms) })
  state.jobs = state.jobs.slice(0, 20)
  powerLog("job", name, detail, Math.round(ms))
}
export function noteServed(kind: "search" | "recs") {
  if (kind === "search") state.searchesServed++
  else state.recsServed++
}
export function powerStats() {
  const byRoute = new Map<string, number[]>()
  for (const a of state.api) byRoute.set(a.route, [...(byRoute.get(a.route) || []), a.ms])
  const api = [...byRoute.entries()].map(([route, arr]) => {
    const sorted = [...arr].sort((x, y) => x - y)
    return { route, calls: arr.length, avg_ms: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
      p95_ms: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))], last_ms: arr[0] }
  }).sort((a, b) => b.calls - a.calls)
  const hits = state.cacheHits, misses = state.cacheMisses
  return {
    api, api_calls: state.api.length,
    cache: { hits, misses, hit_rate: hits + misses ? Math.round((hits / (hits + misses)) * 100) : null,
      index_size: state.indexSize, index_built_at: state.indexBuiltAt || null },
    power_log: state.powerLog.slice(0, 40),
    workflows: state.workflows.slice(0, 15),
    jobs: state.jobs.slice(0, 10),
    searches_served: state.searchesServed,
    recommendations_served: state.recsServed,
  }
}
