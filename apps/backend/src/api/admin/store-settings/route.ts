import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getSettings, saveSettings } from "../../../lib/store-settings"
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json({ settings: await getSettings(req.scope) })
}
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const settings = await saveSettings(req.scope, (req.body as any) || {})
  res.json({ settings, saved: true })
}
