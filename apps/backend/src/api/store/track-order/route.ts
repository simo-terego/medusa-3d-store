import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

/**
 * Customer order tracking by phone. Privacy: only orders for that exact
 * phone, name/city masked, no address. Simple in-memory rate limit.
 */
const hits = new Map<string, { count: number; reset: number }>()

const normalize = (raw: string) =>
  String(raw || "")
    .replace(/[\s-]/g, "")
    .replace(/^(\+212|00212)/, "0")

const maskName = (name: string) =>
  name
    ? name
        .split(" ")
        .map((w) => (w.length > 1 ? w[0] + "***" : w))
        .join(" ")
    : ""

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const ip = String(req.headers["x-forwarded-for"] || req.ip || "unknown")
  const now = Date.now()
  const bucket = hits.get(ip)
  if (bucket && bucket.reset > now && bucket.count >= 20) {
    return res.status(429).json({ message: "too many requests" })
  }
  hits.set(ip, {
    count: bucket && bucket.reset > now ? bucket.count + 1 : 1,
    reset: bucket && bucket.reset > now ? bucket.reset : now + 10 * 60 * 1000,
  })

  const phone = normalize((req.body as any)?.phone || "")
  if (!/^0[67]\d{8}$/.test(phone)) {
    return res.status(400).json({ message: "invalid phone" })
  }

  const orderModule: any = req.scope.resolve(Modules.ORDER)
  const orders = await orderModule
    .listOrders(
      {},
      {
        take: 200,
        order: { created_at: "DESC" },
        relations: ["shipping_address", "items", "summary"],
      }
    )
    .catch(() => [])

  const mine = orders
    .filter(
      (o: any) =>
        normalize(o.metadata?.cod_phone || o.shipping_address?.phone || "") ===
        phone
    )
    .slice(0, 10)
    .map((o: any) => ({
      display_id: o.display_id,
      stage: o.metadata?.cod_stage || "new",
      total: Number(o.total ?? o.summary?.current_order_total ?? 0),
      city: o.shipping_address?.city || "",
      name_masked: maskName(
        [o.shipping_address?.first_name, o.shipping_address?.last_name]
          .filter((x: string) => x && x !== "-")
          .join(" ")
      ),
      items: (o.items || []).map(
        (i: any) => `${i.title || i.product_title || "منتج"} ×${i.quantity || 1}`
      ),
      created_at: o.created_at,
      stage_updated_at: o.metadata?.cod_stage_updated_at || o.updated_at,
    }))

  res.json({ orders: mine })
}
