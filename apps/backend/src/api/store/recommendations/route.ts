import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getProductIndex } from "../../../lib/product-index"
import { liveStats, recordApi, noteServed } from "../../../lib/node-power"

/**
 * Smart recommendations without AI: same category + close price band +
 * live popularity (views) + freshness. Seed by product_id or viewed ids.
 * GET /store/recommendations?product_id=...&viewed=id1,id2&limit=8
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const started = Date.now()
  const query: any = req.query || {}
  const limit = Math.min(12, Math.max(1, Number(query.limit || 8)))
  const seedIds = [query.product_id, ...String(query.viewed || "").split(",")]
    .map((x: string) => String(x || "").trim())
    .filter(Boolean)
  const items = await getProductIndex(req.scope)
  const seeds = items.filter((p) => seedIds.includes(p.id))
  const seedCats = new Set(seeds.flatMap((p) => p.category_ids))
  const seedPrices = seeds.map((p) => p.price_mad).filter((x): x is number => x != null)
  const avgPrice = seedPrices.length ? seedPrices.reduce((a, b) => a + b, 0) / seedPrices.length : null
  const views = new Map(liveStats().top_viewed.map((v: any) => [v.id, v.count]))

  const scored = items
    .filter((p) => !seedIds.includes(p.id))
    .map((p) => {
      let score = 0
      const reasons: string[] = []
      if (p.category_ids.some((c) => seedCats.has(c))) { score += 40; reasons.push("same_category") }
      if (avgPrice != null && p.price_mad != null) {
        const diff = Math.abs(p.price_mad - avgPrice) / Math.max(avgPrice, 1)
        if (diff < 0.35) { score += 25; reasons.push("close_price") }
        else if (diff < 0.7) score += 10
      }
      const v = views.get(p.id) || 0
      if (v > 0) { score += Math.min(20, v * 2); reasons.push("trending") }
      if (p.free_shipping) score += 5
      const ageDays = (Date.now() - new Date(p.created_at).getTime()) / 86_400_000
      if (ageDays < 14) { score += 8; reasons.push("new") }
      return { p, score, reasons }
    })
    .sort((a, b) => b.score - a.score)

  recordApi("store/recommendations", Date.now() - started); noteServed("recs")
  res.json({
    results: scored.slice(0, limit).map(({ p, score, reasons }) => ({ ...p, haystack: undefined, score, reasons })),
    took_ms: Date.now() - started,
    based_on: seedIds.length,
  })
}
