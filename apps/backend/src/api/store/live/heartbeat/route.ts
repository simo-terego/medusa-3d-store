import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { heartbeat } from "../../../../lib/node-power"

/** Live presence: storefront pings every 20s; returns viewers now. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body: any = req.body || {}
  const sessionId = String(body.session_id || "").slice(0, 64)
  if (!sessionId) return res.status(400).json({ error: "session_id required" })
  const product =
    body.product_id && body.product_title
      ? {
          id: String(body.product_id),
          title: String(body.product_title).slice(0, 120),
          handle: String(body.product_handle || ""),
          thumbnail: body.product_thumbnail || null,
        }
      : undefined
  res.json(heartbeat(sessionId, String(body.path || "/").slice(0, 200), product))
}
