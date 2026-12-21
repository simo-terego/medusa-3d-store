import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { fuzzyScore, recordSearch, recordApi, noteServed } from "../../../../lib/node-power"
import { getProductIndex } from "../../../../lib/product-index"

/**
 * Instant fuzzy search served from a cached in-memory index.
 * Arabic/French/English, accent + typo tolerant. Returns in milliseconds.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const started = Date.now()
  const q = String((req.query as any)?.q || "").slice(0, 80)
  const limit = Math.min(12, Math.max(1, Number((req.query as any)?.limit || 8)))
  const items = await getProductIndex(req.scope)
  if (!q.trim()) {
    return res.json({ query: q, results: [], suggestions: [], took_ms: Date.now() - started, index_size: items.length })
  }
  const scored = items
    .map((p) => ({ p, score: fuzzyScore(q, p.haystack) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.p.price_mad ?? 1e9) - (b.p.price_mad ?? 1e9))
  recordSearch(q, scored.length)
  recordApi("store/search/instant", Date.now() - started); noteServed("search")
  res.json({
    query: q,
    results: scored.slice(0, limit).map(({ p, score }) => ({ ...p, haystack: undefined, score })),
    total: scored.length,
    took_ms: Date.now() - started,
    index_size: items.length,
  })
}
