import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { liveStats } from "../../../../lib/node-power"

/** Public lite stats for homepage trending + live counters. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  const s = liveStats()
  res.json({
    viewers_now: s.viewers_now,
    total_views: s.total_views,
    top_viewed: s.top_viewed,
    top_searches: s.top_searches.slice(0, 5),
  })
}
