import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules, ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { COD_ZONES, FREE_SHIPPING_THRESHOLD_MAD, LOYALTY, CONFIRMATION_STAGES } from "../../../lib/cod-config"

/** COD admin API (like cod/Bagisto): pipeline, cash ledger, abandoned carts, product helpers. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const orderModule: any = req.scope.resolve(Modules.ORDER)
  const cartModule: any = req.scope.resolve(Modules.CART)
  const productModule: any = req.scope.resolve(Modules.PRODUCT)
  const orders = await orderModule.listOrders({}, { take: 200, order: { created_at: "DESC" }, relations: ["shipping_address", "items", "summary"] }).catch(() => [])
  const carts = await cartModule.listCarts({}, { take: 100, order: { created_at: "DESC" }, relations: ["items"] }).catch(() => [])
  const products = await productModule.listProducts({}, { take: 200, relations: ["images"] }).catch(() => [])
  // Prices live in the pricing module link: fetch via query graph.
  const priceByProduct: Record<string, number> = {}
  try {
    const query: any = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({ entity: "product", fields: ["id", "variants.prices.amount", "variants.prices.currency_code"], pagination: { take: 200 } })
    for (const prod of data || []) {
      const amounts = (prod.variants || []).flatMap((v: any) => (v.prices || []).filter((x: any) => x.currency_code === "mad").map((x: any) => Number(x.amount)))
      if (amounts.length) priceByProduct[prod.id] = Math.min(...amounts)
    }
  } catch { /* prices optional in admin */ }

  const stageCounts: Record<string, number> = Object.fromEntries(CONFIRMATION_STAGES.map(s => [s, 0]))
  let deliveredTotal = 0, deliveredShipping = 0, commissionTotal = 0, pendingCash = 0
  const orderRows = orders.map((o: any) => {
    const stage = o.metadata?.cod_stage || "new"
    if (stage in stageCounts) stageCounts[stage]++
    const total = Number(o.total ?? o.summary?.current_order_total ?? 0)
    const shipping = Number(o.shipping_total ?? 0)
    if (stage === "delivered") { deliveredTotal += total; deliveredShipping += shipping }
    if (["confirmed","ready_to_ship","dispatched"].includes(stage)) pendingCash += total
    return { id: o.id, display_id: o.display_id, stage, total, shipping,
      phone: o.metadata?.cod_phone || o.shipping_address?.phone || "",
      phone_risk: o.metadata?.cod_phone_risk || "ok",
      call_attempts: Number(o.metadata?.cod_call_attempts || 0),
      notes: o.metadata?.cod_notes || "",
      city: o.shipping_address?.city || "", name: [o.shipping_address?.first_name, o.shipping_address?.last_name].filter(Boolean).join(" "),
      created_at: o.created_at, items: (o.items||[]).map((i:any)=>`${i.title||i.product_title||"منتج"} ×${i.quantity||1}`) }
  })
  const productRows = products.map((p: any) => {
    const commission = Number(p.metadata?.commission_mad || p.metadata?.commission || 0)
    if (p.status === "published") commissionTotal += 0 // per-sale, shown per product
    const price = priceByProduct[p.id] ?? null
    const cost = p.metadata?.cost_mad != null ? Number(p.metadata.cost_mad) : null
    return { id: p.id, title: p.title, status: p.status, photos: p.images?.length || 0, price_mad: price,
      margin_mad: price != null && cost != null ? price - cost : (commission || null),
      photo_warning: (p.images?.length || 0) < 3,
      cost_mad: p.metadata?.cost_mad ?? null, commission_mad: commission || null,
      supplier: p.metadata?.supplier || p.metadata?.source || "" }
  })
  const abandoned = carts.filter((c: any) => !c.completed_at && (c.items?.length || 0) > 0)
    .map((c: any) => ({ id: c.id, email: c.email || "", phone: c.shipping_address?.phone || c.metadata?.phone || "",
      items: c.items?.length || 0, created_at: c.created_at }))
  res.json({ stages: CONFIRMATION_STAGES, stage_counts: stageCounts, orders: orderRows,
    ledger: { delivered_total: deliveredTotal, delivered_shipping: deliveredShipping,
      cash_to_collect: pendingCash, net_after_shipping: deliveredTotal - deliveredShipping },
    products: productRows, abandoned_carts: abandoned,
    settings: { zones: COD_ZONES, free_shipping_threshold_mad: FREE_SHIPPING_THRESHOLD_MAD, loyalty: LOYALTY,
      promotions_note: "أكواد التخفيض: من Promotions في القائمة الجانبية (FREESHIP300 للتوصيل المجاني فوق 300)" } })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { order_id, stage, call_attempts, notes } = (req.body || {}) as any
  if (!order_id) return res.status(400).json({ message: "order_id required" })
  if (stage && !CONFIRMATION_STAGES.includes(stage)) return res.status(400).json({ message: "invalid stage" })
  const orderModule: any = req.scope.resolve(Modules.ORDER)
  const order = await orderModule.retrieveOrder(order_id)
  const metadata = { ...(order.metadata || {}) }
  if (stage) metadata.cod_stage = stage
  if (call_attempts !== undefined) metadata.cod_call_attempts = Number(call_attempts)
  if (notes !== undefined) metadata.cod_notes = String(notes)
  metadata.cod_stage_updated_at = new Date().toISOString()
  await orderModule.updateOrders(order_id, { metadata })
  res.json({ ok: true, order_id, metadata })
}
