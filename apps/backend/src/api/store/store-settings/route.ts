import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getSettings } from "../../../lib/store-settings"
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json({ settings: await getSettings(req.scope) })
}
