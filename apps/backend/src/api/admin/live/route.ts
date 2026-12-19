import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { liveStats } from "../../../lib/node-power"

/** Admin realtime panel: viewers, views, searches, server metrics. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json(liveStats())
}
