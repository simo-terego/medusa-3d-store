import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules, ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requirePerm } from "../../../lib/roles"

/** LAMSA POS: catalogue for the till, real Medusa orders, cash shifts. */
const posState = async (scope: any) => {
  const store: any = scope.resolve(Modules.STORE)
  const stores = await store.listStores()
  return { store, row: stores?.[0], state: stores?.[0]?.metadata?.lamsa_pos || { shifts: [] } }
}
const saveState = async (scope: any, state: any) => {
  const { store, row } = await posState(scope)
  await store.updateStores(row.id, { metadata: { ...(row.metadata || {}), lamsa_pos: state } })
}
const salesOf = async (scope: any) => {
  const om: any = scope.resolve(Modules.ORDER)
  const orders = await om.listOrders({}, { take: 300, order: { created_at: "DESC" }, relations: ["shipping_address", "items", "summary"] }).catch(() => [])
  return orders.filter((o: any) => o.metadata?.pos).map((o: any) => ({
    id: o.id, display_id: o.display_id, created_at: o.created_at,
    total: Number(o.total ?? o.summary?.current_order_total ?? o.metadata?.pos_total ?? 0),
    payment: o.metadata?.pos_payment || "cash", shift_id: o.metadata?.pos_shift_id || null,
    received: Number(o.metadata?.pos_received || 0), change: Number(o.metadata?.pos_change || 0),
    discount: Number(o.metadata?.pos_discount || 0), refunded: Number(o.metadata?.pos_refund_amount || 0),
    refunded_at: o.metadata?.pos_refunded_at || null, stage: o.metadata?.cod_stage || "",
    name: [o.shipping_address?.first_name, o.shipping_address?.last_name].filter(Boolean).join(" "),
    phone: o.metadata?.cod_phone || o.shipping_address?.phone || "", city: o.shipping_address?.city || "",
    items: (o.items || []).map((i: any) => ({ title: i.title || i.product_title || "", quantity: Number(i.quantity || 1), unit_price: Number(i.unit_price || 0) })),
  }))
}
const shiftTotals = (shift: any, sales: any[]) => {
  const mine = sales.filter((s) => s.shift_id === shift.id)
  const cash = mine.filter((s) => s.payment === "cash").reduce((a, s) => a + s.total - s.refunded, 0)
  const card = mine.filter((s) => s.payment === "card").reduce((a, s) => a + s.total - s.refunded, 0)
  const cod = mine.filter((s) => s.payment === "cod").reduce((a, s) => a + s.total - s.refunded, 0)
  return { ...shift, sales_count: mine.length, cash_sales: cash, card_sales: card, cod_sales: cod,
    expected_cash: Number(shift.starting_cash || 0) + cash }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requirePerm(req.scope, req, res, "pos", 1))) return
  const query: any = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  let products: any[] = []
  try {
    const { data } = await query.graph({ entity: "product",
      fields: ["id", "title", "handle", "thumbnail", "status", "categories.name", "images.url",
        "variants.id", "variants.title", "variants.sku", "variants.barcode", "variants.prices.amount",
        "variants.prices.currency_code", "variants.inventory_quantity", "variants.options.value"],
      pagination: { take: 300 } })
    products = (data || []).filter((p: any) => p.status === "published").map((p: any) => ({
      id: p.id, title: p.title, handle: p.handle,
      thumbnail: (() => { const u = p.images?.[0]?.url || p.thumbnail || ""
        const m = String(u).match(/(?:drive\.google\.com\/thumbnail\?id=|lh3\.googleusercontent\.com\/d\/)([A-Za-z0-9_-]+)/)
        return m ? `https://lh3.googleusercontent.com/d/${m[1]}=w400` : u })(),
      category: p.categories?.[0]?.name || "",
      variants: (p.variants || []).map((v: any) => ({
        id: v.id, title: v.title, sku: v.sku || "", barcode: v.barcode || "",
        size: (v.options || []).map((o: any) => o.value).join(" / ") || v.title || "",
        price: Number((v.prices || []).find((x: any) => x.currency_code === "mad")?.amount ?? (v.prices || [])[0]?.amount ?? 0),
        stock: v.inventory_quantity ?? null,
      })).filter((v: any) => v.price > 0),
    })).filter((p: any) => p.variants.length)
  } catch (e: any) { return res.status(500).json({ message: e?.message || "catalogue failed" }) }
  const { state } = await posState(req.scope)
  const sales = await salesOf(req.scope)
  const shifts = (state.shifts || []).map((s: any) => shiftTotals(s, sales))
  res.json({ products, sales, shifts, open_shift: shifts.find((s: any) => !s.closed_at) || null })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const b: any = req.body || {}
  if (!(await requirePerm(req.scope, req, res, "pos", b.action === "refund" ? 3 : 2))) return
  const { state } = await posState(req.scope)
  state.shifts = state.shifts || []
  if (b.action === "open_shift") {
    if (state.shifts.some((s: any) => !s.closed_at)) return res.status(400).json({ message: "shift already open" })
    const shift = { id: `shift_${Date.now()}`, opened_at: new Date().toISOString(), closed_at: null,
      starting_cash: Math.max(0, Number(b.starting_cash || 0)), cashier: String(b.cashier || "") }
    state.shifts.unshift(shift); await saveState(req.scope, state)
    return res.json({ ok: true, shift })
  }
  if (b.action === "close_shift") {
    const shift = state.shifts.find((s: any) => s.id === b.shift_id && !s.closed_at)
    if (!shift) return res.status(404).json({ message: "open shift not found" })
    const sales = await salesOf(req.scope)
    const totals = shiftTotals(shift, sales)
    shift.closed_at = new Date().toISOString()
    shift.counted_cash = Math.max(0, Number(b.counted_cash || 0))
    shift.expected_cash = totals.expected_cash
    shift.difference = shift.counted_cash - totals.expected_cash
    await saveState(req.scope, state)
    return res.json({ ok: true, shift: { ...totals, ...shift } })
  }
  if (b.action === "refund") {
    const om: any = req.scope.resolve(Modules.ORDER)
    const order = await om.retrieveOrder(b.order_id).catch(() => null)
    if (!order?.metadata?.pos) return res.status(404).json({ message: "POS order not found" })
    const total = Number(order.total ?? order.metadata?.pos_total ?? 0)
    const amount = Math.min(total, Math.max(0, Number(b.amount ?? total)))
    await om.updateOrders(order.id, { metadata: { ...(order.metadata || {}),
      pos_refund_amount: amount, pos_refunded_at: new Date().toISOString(),
      pos_refund_reason: String(b.reason || ""), cod_stage: amount >= total ? "returned" : order.metadata.cod_stage } })
    return res.json({ ok: true, order_id: order.id, refunded: amount })
  }
  if (b.action !== "sale") return res.status(400).json({ message: "unknown action" })
  const items = (b.items || []).filter((i: any) => i.variant_id && Number(i.quantity) > 0)
  if (!items.length) return res.status(400).json({ message: "empty cart" })
  const open = state.shifts.find((s: any) => !s.closed_at)
  const lines = items.map((i: any) => {
    const unit = Math.max(0, Number(i.unit_price || 0)), qty = Math.max(1, Math.floor(Number(i.quantity)))
    const lineDiscount = Math.min(unit * qty, Math.max(0, Number(i.line_discount || 0)))
    return { ...i, quantity: qty, unit_price: unit, line_discount: lineDiscount, line_total: unit * qty - lineDiscount }
  })
  const subtotal = lines.reduce((a: number, l: any) => a + l.line_total, 0)
  const cartDiscount = Math.round(subtotal * Math.min(90, Math.max(0, Number(b.cart_discount_pct || 0)))) / 100
  const total = Math.max(0, Math.round((subtotal - cartDiscount) * 100) / 100)
  const payment = ["cash", "cod", "card"].includes(b.payment) ? b.payment : "cash"
  const received = payment === "cash" ? Math.max(0, Number(b.received || 0)) : total
  if (payment === "cash" && received < total) return res.status(400).json({ message: "received less than total" })
  const name = String(b.customer?.name || "زبون المحل").trim()
  const phone = String(b.customer?.phone || "").trim(), city = String(b.customer?.city || "").trim()
  const om: any = req.scope.resolve(Modules.ORDER)
  const order = await om.createOrders([{
    currency_code: "mad",
    email: phone ? `pos-${phone.replace(/\D/g, "")}@lamsa.ma` : "pos@lamsa.ma",
    shipping_address: { first_name: name, last_name: "", phone, city, country_code: "ma", address_1: city || "المحل" },
    items: lines.map((l: any) => ({ title: `${l.title}${l.size ? ` — ${l.size}` : ""}`, product_id: l.product_id,
      variant_id: l.variant_id, quantity: l.quantity, unit_price: subtotal ? (l.line_total * total / subtotal) / l.quantity : 0,
      metadata: { pos_unit_price: l.unit_price, pos_line_discount: l.line_discount } })),
    metadata: { pos: true, pos_payment: payment, pos_total: total, pos_subtotal: subtotal,
      pos_discount: Math.round((lines.reduce((a: number, l: any) => a + l.line_discount, 0) + cartDiscount) * 100) / 100,
      pos_cart_discount_pct: Number(b.cart_discount_pct || 0), pos_received: received,
      pos_change: Math.max(0, received - total), pos_shift_id: open?.id || null,
      cod_stage: payment === "cod" ? "confirmed" : "delivered", cod_phone: phone,
      cod_notes: String(b.notes || ""), cod_stage_updated_at: new Date().toISOString() },
  }]).then((r: any) => Array.isArray(r) ? r[0] : r)
  res.json({ ok: true, order: { id: order.id, display_id: order.display_id, total, received,
    change: Math.max(0, received - total), payment, items: lines, customer: { name, phone, city },
    created_at: order.created_at || new Date().toISOString() } })
}
