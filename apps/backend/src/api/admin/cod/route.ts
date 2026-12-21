import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules, ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { COD_ZONES, FREE_SHIPPING_THRESHOLD_MAD, LOYALTY, CONFIRMATION_STAGES } from "../../../lib/cod-config"
import { myPerms, currentEmail } from "../../../lib/roles"
import { getOpsState, saveOpsState, audit, uid } from "../../../lib/ops"


const sourceBrand = (md: any): string => {
  const sup = String(md?.supplier || "")
  if (/stock ?dyali/i.test(sup) || md?.affiliate_platform === "Stock Dyali") return "Stock Dyali"
  if (/broxe/i.test(sup)) return "BROXE"
  if (/azclassic/i.test(sup)) return "AZClassic"
  if (/samara/i.test(sup)) return "Samara"
  if (/cod ?outfit/i.test(sup) || md?.affiliate_platform === "COD Outfit") return "COD Outfit"
  return sup ? sup.split(" via ")[0] : "أخرى"
}
const profitOf = (p: any, price: number | null): number | null => {
  const commission = Number(p.metadata?.commission_mad || p.metadata?.benefit_mad || p.metadata?.commission || 0)
  if (commission > 0) return commission
  const cost = p.metadata?.cost_mad != null ? Number(p.metadata.cost_mad) : null
  return price != null && cost != null ? price - cost : null
}

/** COD admin API (like cod/Bagisto): pipeline, cash ledger, abandoned carts, product helpers. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const me = await myPerms(req.scope, req)
  if (!["dashboard","orders","alerts","profits","analytics","customers","products_stock","sync"].some((m) => (me.perms[m] ?? 0) >= 1))
    return res.status(403).json({ message: "permission denied" })
  const orderModule: any = req.scope.resolve(Modules.ORDER)
  const cartModule: any = req.scope.resolve(Modules.CART)
  const productModule: any = req.scope.resolve(Modules.PRODUCT)
  const orders = await orderModule.listOrders({}, { take: 200, order: { created_at: "DESC" }, relations: ["shipping_address", "items", "summary"] }).catch(() => [])
  const carts = await cartModule.listCarts({}, { take: 100, order: { created_at: "DESC" }, relations: ["items"] }).catch(() => [])
  const products = await productModule.listProducts({}, { take: 200, relations: ["images"] }).catch(() => [])
  // Prices live in the pricing module link: fetch via query graph.
  const priceByProduct: Record<string, number> = {}
  const stockByProduct: Record<string, number> = {}
  const graphByProduct: Record<string, any> = {}
  try {
    const query: any = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({ entity: "product", fields: ["id", "handle", "thumbnail", "categories.name", "collection.title", "options.title", "options.values.value", "variants.id", "variants.title", "variants.sku", "variants.manage_inventory", "variants.options.value", "variants.prices.amount", "variants.prices.currency_code", "variants.inventory_quantity"], pagination: { take: 300 } })
    for (const prod of data || []) {
      graphByProduct[prod.id] = prod
      const amounts = (prod.variants || []).flatMap((v: any) => (v.prices || []).filter((x: any) => x.currency_code === "mad").map((x: any) => Number(x.amount)))
      if (amounts.length) priceByProduct[prod.id] = Math.min(...amounts)
      const qtys=(prod.variants||[]).map((v:any)=>v.inventory_quantity).filter((x:any)=>x!=null)
      if (qtys.length) stockByProduct[prod.id]=qtys.reduce((a:number,b:number)=>a+Number(b),0)
    }
  } catch { /* prices optional in admin */ }
  // Real stock per variant from inventory levels (inventory_quantity is not
  // populated in admin graph queries).
  const stockByVariant: Record<string, number> = {}
  try {
    const query: any = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({ entity: "product", fields: ["id",
      "variants.id", "variants.inventory_items.inventory.location_levels.stocked_quantity",
      "variants.inventory_items.inventory.location_levels.reserved_quantity"], pagination: { take: 300 } })
    for (const prod of data || []) {
      let total = 0, seen = false
      for (const v of prod.variants || []) {
        const levels = (v.inventory_items || []).flatMap((ii: any) => ii.inventory?.location_levels || [])
        if (!levels.length) continue
        const qty = levels.reduce((a: number, l: any) => a + Number(l.stocked_quantity || 0) - Number(l.reserved_quantity || 0), 0)
        stockByVariant[v.id] = qty; total += qty; seen = true
      }
      if (seen) stockByProduct[prod.id] = total
    }
  } catch { /* stock optional in admin */ }

  const medusaById: Record<string, any> = {}
  try {
    const query: any = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({ entity: "order", fields: ["id", "status", "currency_code", "email", "sales_channel.name", "payment_collections.status", "payment_collections.amount", "payment_collections.captured_amount", "fulfillments.packed_at", "fulfillments.shipped_at", "fulfillments.delivered_at", "fulfillments.canceled_at"], pagination: { take: 200 } })
    for (const o of data || []) {
      const pcs = o.payment_collections || []
      const captured = pcs.reduce((a: number, x: any) => a + Number(x.captured_amount || 0), 0)
      const due = pcs.reduce((a: number, x: any) => a + Number(x.amount || 0), 0)
      o.payment_status = captured > 0 && due > 0 && captured >= due ? "paid"
        : captured > 0 ? "partially_paid"
        : pcs.some((x: any) => x.status === "authorized") ? "authorized"
        : pcs.some((x: any) => x.status === "canceled") ? "canceled" : "not_paid"
      const fs = (o.fulfillments || []).filter((x: any) => !x.canceled_at)
      o.fulfillment_status = fs.some((x: any) => x.delivered_at) ? "delivered"
        : fs.some((x: any) => x.shipped_at) ? "shipped"
        : fs.length ? "fulfilled" : "not_fulfilled"
      medusaById[o.id] = o
    }
  } catch { /* Medusa fields optional */ }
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
      status: medusaById[o.id]?.status || o.status || "", payment_status: medusaById[o.id]?.payment_status || "",
      fulfillment_status: medusaById[o.id]?.fulfillment_status || "", currency_code: medusaById[o.id]?.currency_code || o.currency_code || "mad",
      email: medusaById[o.id]?.email || o.email || "", channel: medusaById[o.id]?.sales_channel?.name || "",
      phone: o.metadata?.cod_phone || o.shipping_address?.phone || "",
      phone_risk: o.metadata?.cod_phone_risk || "ok",
      call_attempts: Number(o.metadata?.cod_call_attempts || 0),
      notes: o.metadata?.cod_notes || "",
      city: o.shipping_address?.city || "", address: o.shipping_address?.address_1 || "", quartier: o.shipping_address?.address_2 || "",
      sync_sent_at: o.metadata?.cod_sync_sent_at || null,
      history: o.metadata?.cod_history || [], call_outcome: o.metadata?.cod_call_outcome || "",
      next_callback: o.metadata?.cod_next_callback || null, cancel_reason: o.metadata?.cod_cancel_reason || "",
      batch_id: o.metadata?.cod_batch_id || null, source: o.metadata?.cod_source || (o.metadata?.pos ? "POS" : "store"), name: [o.shipping_address?.first_name, o.shipping_address?.last_name].filter(Boolean).join(" "),
      created_at: o.created_at, stage_updated_at: o.metadata?.cod_stage_updated_at || o.updated_at || o.created_at,
      items: (o.items||[]).map((i:any)=>`${i.title||i.product_title||"منتج"} ×${i.quantity||1}`),
      item_details: (o.items||[]).map((i:any)=>({ product_id: i.product_id || null, title: i.title||i.product_title||"", quantity: Number(i.quantity||1), unit_price: Number(i.unit_price||0) })) }
  })
  const productRows = products.map((p: any) => {
    const commission = Number(p.metadata?.commission_mad || p.metadata?.commission || 0)
    if (p.status === "published") commissionTotal += 0 // per-sale, shown per product
    const price = priceByProduct[p.id] ?? null
    const cost = p.metadata?.cost_mad != null ? Number(p.metadata.cost_mad) : null
    const g = graphByProduct[p.id] || {}
    const thumbRaw = p.images?.[0]?.url || g.thumbnail || p.thumbnail || ""
    const dm = String(thumbRaw).match(/(?:drive\.google\.com\/thumbnail\?id=|lh3\.googleusercontent\.com\/d\/)([A-Za-z0-9_-]+)/)
    return { id: p.id, title: p.title, handle: g.handle || p.handle || "", status: p.status,
      thumbnail: dm ? `https://lh3.googleusercontent.com/d/${dm[1]}=w200` : thumbRaw,
      categories: (g.categories || []).map((c: any) => c.name).filter(Boolean),
      collection: g.collection?.title || "",
      options: (g.options || []).map((o: any) => ({ title: o.title, values: (o.values || []).map((v: any) => v.value) })),
      variants: (g.variants || []).map((v: any) => ({ id: v.id, title: v.title || "",
        size: (v.options || []).map((o: any) => o.value).join(" / ") || v.title || "",
        sku: v.sku || "", manage_inventory: v.manage_inventory !== false,
        stock: stockByVariant[v.id] ?? v.inventory_quantity ?? null,
        price_mad: Number((v.prices || []).find((x: any) => x.currency_code === "mad")?.amount ?? price ?? 0) || null })),
      photos: p.images?.length || 0, price_mad: price,
      margin_mad: price != null && cost != null ? price - cost : (commission || null),
      photo_warning: (p.images?.length || 0) < 3,
      cost_mad: p.metadata?.cost_mad ?? null, commission_mad: commission || null,
      supplier: p.metadata?.supplier || p.metadata?.source || "", stock: stockByProduct[p.id] ?? null,
      source_brand: sourceBrand(p.metadata), profit_mad: profitOf(p, price) }
  })
  const abandoned = carts.filter((c: any) => !c.completed_at && (c.items?.length || 0) > 0)
    .map((c: any) => ({ id: c.id, email: c.email || "", phone: c.shipping_address?.phone || c.metadata?.phone || "",
      items: c.items?.length || 0, created_at: c.created_at }))

  // Analytics like jemlaenligne/cod dashboard: sales buckets, rates, tops, customers.
  const days: any[] = []
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    const key = d.toDateString()
    const dayOrders = orderRows.filter((o: any) => new Date(o.created_at).toDateString() === key)
    days.push({ date: d.toISOString().slice(0, 10), orders: dayOrders.length,
      sales: dayOrders.filter((o:any)=>o.stage!=="cancelled").reduce((a:number,o:any)=>a+o.total,0),
      delivered: dayOrders.filter((o:any)=>o.stage==="delivered").length })
  }
  const totalOrders = orderRows.length || 1
  const confirmedCount = orderRows.filter((o:any)=>["confirmed","ready_to_ship","dispatched","delivered"].includes(o.stage)).length
  const rates = {
    confirmation: Math.round(confirmedCount / totalOrders * 100),
    delivery: Math.round((stageCounts.delivered || 0) / totalOrders * 100),
    return_rate: Math.round((stageCounts.returned || 0) / totalOrders * 100),
    cancel_rate: Math.round((stageCounts.cancelled || 0) / totalOrders * 100),
    aov: Math.round(orderRows.filter((o:any)=>o.stage!=="cancelled").reduce((a:number,o:any)=>a+o.total,0) / Math.max(1, orderRows.filter((o:any)=>o.stage!=="cancelled").length)),
  }
  const countBy = (vals: string[]) => Object.entries(vals.reduce((m:any,v)=>{ if(v) m[v]=(m[v]||0)+1; return m },{})).map(([name,count])=>({name,count})).sort((a:any,b:any)=>b.count-a.count).slice(0,8)
  const topProducts = countBy(orderRows.flatMap((o:any)=>o.items.map((i:string)=>i.replace(/ ×\d+$/,""))))
  const topCities = countBy(orderRows.map((o:any)=>o.city))
  const custMap: Record<string, any> = {}
  for (const o of orderRows) {
    const k = o.phone || o.name || o.id
    custMap[k] = custMap[k] || { name: o.name, phone: o.phone, city: o.city, orders: 0, delivered: 0, spent: 0, last_at: o.created_at }
    custMap[k].orders++; if (o.stage === "delivered") { custMap[k].delivered++; custMap[k].spent += o.total }
    if (new Date(o.created_at) > new Date(custMap[k].last_at)) custMap[k].last_at = o.created_at
  }
  const customers = Object.values(custMap).sort((a:any,b:any)=>b.orders-a.orders).slice(0,30)
  const lowStock = productRows.filter((p:any)=>p.status==="published" && p.stock!=null && p.stock<=5)

  // Affiliate profit: earned only on delivered; pending = confirmed..dispatched;
  // in-confirmation = new/calling; lost = returned (cancelled shown apart).
  const prodById: Record<string, any> = Object.fromEntries(productRows.map((p: any) => [p.id, p]))
  const prodByTitle: Record<string, any> = Object.fromEntries(productRows.map((p: any) => [String(p.title).toLowerCase(), p]))
  const blank = () => ({ earned: 0, pending: 0, in_confirmation: 0, lost_returned: 0, lost_cancelled: 0, units_delivered: 0, orders_delivered: 0 })
  const affTotal = blank()
  const bySource: Record<string, any> = {}
  const byProduct: Record<string, any> = {}
  let unknownProfitUnits = 0
  for (const o of orderRows) {
    const bucket = o.stage === "delivered" ? "earned"
      : ["confirmed", "ready_to_ship", "dispatched"].includes(o.stage) ? "pending"
      : ["new", "calling"].includes(o.stage) ? "in_confirmation"
      : o.stage === "returned" ? "lost_returned" : "lost_cancelled"
    const seenSources = new Set<string>()
    for (const it of o.item_details || []) {
      const prod = (it.product_id && prodById[it.product_id]) || prodByTitle[String(it.title).toLowerCase()]
      if (!prod || prod.profit_mad == null) { unknownProfitUnits += it.quantity; continue }
      const amount = prod.profit_mad * it.quantity
      const src = prod.source_brand
      bySource[src] = bySource[src] || { source: src, ...blank() }
      byProduct[prod.id] = byProduct[prod.id] || { id: prod.id, title: prod.title, source: src, profit_per_unit: prod.profit_mad, ...blank() }
      for (const agg of [affTotal, bySource[src], byProduct[prod.id]]) {
        agg[bucket] += amount
        if (bucket === "earned") agg.units_delivered += it.quantity
      }
      if (bucket === "earned" && !seenSources.has(src)) { bySource[src].orders_delivered++; seenSources.add(src) }
    }
    if (bucket === "earned") affTotal.orders_delivered++
  }
  const affiliate = {
    total: affTotal,
    by_source: Object.values(bySource).sort((a: any, b: any) => (b.earned + b.pending) - (a.earned + a.pending)),
    by_product: Object.values(byProduct).sort((a: any, b: any) => (b.earned + b.pending) - (a.earned + a.pending)).slice(0, 20),
    unknown_profit_units: unknownProfitUnits,
  }
  // Confirmation reminders: unconfirmed orders, oldest first, with age + attempts.
  const now = Date.now()
  const reminders = orderRows
    .filter((o: any) => ["new", "calling"].includes(o.stage))
    .map((o: any) => ({ ...o, age_hours: Math.round((now - new Date(o.created_at).getTime()) / 360000) / 10 }))
    .sort((a: any, b: any) => b.age_hours - a.age_hours)
  // Live alerts: new orders, unconfirmed >2h, out/low stock, abandoned carts >1h.
  const alerts: any[] = []
  for (const o of orderRows.filter((x: any) => x.stage === "new").slice(0, 10))
    alerts.push({ type: "new_order", id: o.id, display_id: o.display_id, name: o.name, city: o.city, total: o.total, phone: o.phone, at: o.created_at })
  for (const o of reminders.filter((x: any) => x.age_hours >= 2).slice(0, 10))
    alerts.push({ type: "unconfirmed", id: o.id, display_id: o.display_id, name: o.name, age_hours: o.age_hours, call_attempts: o.call_attempts, phone: o.phone, total: o.total, at: o.created_at })
  for (const p of productRows.filter((x: any) => x.status === "published" && x.stock != null && x.stock <= 5))
    alerts.push({ type: p.stock <= 0 ? "out_of_stock" : "low_stock", id: p.id, title: p.title, stock: p.stock })
  for (const c of abandoned.filter((x: any) => now - new Date(x.created_at).getTime() > 3600000).slice(0, 10))
    alerts.push({ type: "abandoned_cart", id: c.id, phone: c.phone, email: c.email, items: c.items, at: c.created_at })

  // Sync center: confirmed+ orders ready to send to affiliate platforms.
  // Prepare-only (CSV / API payload + mark sent) — never submits itself.
  const syncQueue: any[] = []
  for (const o of orderRows) {
    if (!["confirmed", "ready_to_ship", "dispatched"].includes(o.stage)) continue
    const bySrc: Record<string, any[]> = {}
    for (const it of o.item_details || []) {
      const prod = (it.product_id && prodById[it.product_id]) || prodByTitle[String(it.title).toLowerCase()]
      const src = prod?.source_brand || "أخرى"
      ;(bySrc[src] = bySrc[src] || []).push({ product: it.title, sku: prod?.id || "", quantity: it.quantity, unit_price_mad: it.unit_price, profit_mad: prod?.profit_mad ?? null })
    }
    for (const [source, items] of Object.entries(bySrc)) {
      syncQueue.push({ order_id: o.id, display_id: o.display_id, source, stage: o.stage, sync_sent_at: o.sync_sent_at,
        customer: { name: o.name, phone: o.phone, city: o.city, address: o.address, quartier: o.quartier },
        items, total_mad: o.total, payment: "COD", created_at: o.created_at })
    }
  }
  const { state: ops } = await getOpsState(req.scope)
  // Duplicate / risk detection per phone: repeat orders, cancels, returns, blacklist.
  const byPhone: Record<string, any> = {}
  for (const o of orderRows) { const k = String(o.phone || "").replace(/\D/g, ""); if (!k) continue
    byPhone[k] = byPhone[k] || { orders: 0, delivered: 0, cancelled: 0, returned: 0 }
    byPhone[k].orders++; if (o.stage === "delivered") byPhone[k].delivered++
    if (o.stage === "cancelled") byPhone[k].cancelled++; if (o.stage === "returned") byPhone[k].returned++ }
  for (const o of orderRows) { const k = String(o.phone || "").replace(/\D/g, ""); const h = byPhone[k] || { orders: 1, delivered: 0, cancelled: 0, returned: 0 }
    o.risk = { ...h, duplicate: h.orders > 1, blacklisted: !!(k && ops.blacklist?.[k]),
      score: Math.min(100, h.cancelled * 30 + h.returned * 25 + (o.phone_risk !== "ok" ? 20 : 0) + (ops.blacklist?.[k] ? 100 : 0)) } }
  for (const c of customers) { const k = String(c.phone || "").replace(/\D/g, "")
    c.blacklisted = !!(k && ops.blacklist?.[k]); c.note = ops.customer_notes?.[k] || ""
    c.cancelled = byPhone[k]?.cancelled || 0; c.returned = byPhone[k]?.returned || 0 }
  // Cash reconciliation: delivered COD cash vs versements recorded.
  const versed = (ops.versements || []).reduce((a: number, v: any) => a + Number(v.amount || 0), 0)
  const cash = { delivered_cash: deliveredTotal, versed, balance_due: deliveredTotal - versed,
    in_transit: pendingCash, versements: ops.versements || [] }
  res.json({ ops: { batches: ops.batches || [], audit: (ops.audit || []).slice(0, 80), templates: ops.templates,
      blacklist: ops.blacklist || {}, contacted_carts: ops.contacted_carts || {} }, cash, sync_queue: syncQueue, affiliate, reminders, alerts, stages: CONFIRMATION_STAGES, stage_counts: stageCounts, orders: orderRows,
    ledger: { delivered_total: deliveredTotal, delivered_shipping: deliveredShipping,
      cash_to_collect: pendingCash, net_after_shipping: deliveredTotal - deliveredShipping },
    products: productRows, abandoned_carts: abandoned, analytics: { days, rates, top_products: topProducts, top_cities: topCities }, customers, low_stock: lowStock,
    settings: { zones: COD_ZONES, free_shipping_threshold_mad: FREE_SHIPPING_THRESHOLD_MAD, stockdyali_shipping_included: true, affiliate_shipping_included: true, loyalty: LOYALTY,
      promotions_note: "أكواد التخفيض: من Promotions في القائمة الجانبية (FREESHIP300 للتوصيل المجاني فوق 300)" } })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const me = await myPerms(req.scope, req)
  const body = (req.body || {}) as any
  const { order_id, order_ids, stage, call_attempts, notes, mark_sync, action } = body
  // Editable stock per variant from the merged Products page.
  if (action === "stock_set") {
    if (Math.max(me.perms.products_stock ?? 0, me.perms.inventory ?? 0, me.perms.medusa_products ?? 0) < 2)
      return res.status(403).json({ message: "permission denied: products_stock" })
    const variantId = String(body.variant_id || "")
    const quantity = Math.max(0, Math.round(Number(body.quantity)))
    if (!variantId || !Number.isFinite(quantity)) return res.status(400).json({ message: "variant_id and quantity required" })
    const query: any = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({ entity: "product_variant",
      fields: ["id", "title", "product.title", "inventory_items.inventory.id",
        "inventory_items.inventory.location_levels.location_id",
        "inventory_items.inventory.location_levels.stocked_quantity"],
      filters: { id: variantId } }).catch(() => ({ data: [] }))
    const variant = (data || [])[0]
    const item = variant?.inventory_items?.[0]?.inventory
    if (!item?.id) return res.status(404).json({ message: "inventory item not found for variant" })
    const inventory: any = req.scope.resolve(Modules.INVENTORY)
    const level = (item.location_levels || [])[0]
    if (level?.location_id) {
      await inventory.updateInventoryLevels([{ inventory_item_id: item.id, location_id: level.location_id, stocked_quantity: quantity }])
    } else {
      const stockLocation: any = req.scope.resolve(Modules.STOCK_LOCATION)
      const locations = await stockLocation.listStockLocations({}, { take: 1 }).catch(() => [])
      if (!locations?.[0]?.id) return res.status(400).json({ message: "no stock location" })
      await inventory.createInventoryLevels([{ inventory_item_id: item.id, location_id: locations[0].id, stocked_quantity: quantity }])
    }
    await audit(req.scope, req, "stock_set", `${variant.product?.title || variant.title || variantId} = ${quantity}`)
    return res.json({ ok: true, variant_id: variantId, quantity })
  }
  // Operations actions (dispatch batches, versements, blacklist, templates…)
  if (action) {
    const need = action === "templates_save" ? "store_settings" : "ops"
    if ((me.perms[need] ?? me.perms.orders ?? 0) < 2 && (me.perms.orders ?? 0) < 2)
      return res.status(403).json({ message: `permission denied: ${need}` })
    const { state: ops } = await getOpsState(req.scope)
    const om: any = req.scope.resolve(Modules.ORDER)
    const actor = (await currentEmail(req.scope, req)) || "admin"
    const log = (a: string, d: string) => { ops.audit = [{ at: new Date().toISOString(), actor, action: a, detail: d }, ...(ops.audit || [])].slice(0, 300) }
    if (action === "batch_create") {
      const ids = (body.order_ids || []).slice(0, 200)
      if (!ids.length) return res.status(400).json({ message: "order_ids required" })
      const batch = { id: uid("batch"), carrier: String(body.carrier || "يدوي"), note: String(body.note || ""),
        order_ids: ids, display_ids: body.display_ids || [], total: Number(body.total || 0),
        status: "prepared", created_at: new Date().toISOString(), created_by: actor }
      ops.batches = [batch, ...(ops.batches || [])].slice(0, 100)
      for (const id of ids) { const ord = await om.retrieveOrder(id).catch(() => null); if (!ord) continue
        await om.updateOrders(id, { metadata: { ...(ord.metadata || {}), cod_batch_id: batch.id,
          cod_stage: ord.metadata?.cod_stage === "confirmed" ? "ready_to_ship" : ord.metadata?.cod_stage,
          cod_history: [...(ord.metadata?.cod_history || []), { at: batch.created_at, actor, event: "batch", detail: batch.carrier }].slice(-50) } }) }
      log("batch_create", `${batch.carrier} · ${ids.length} orders · ${batch.total} MAD`)
      await saveOpsState(req.scope, ops); return res.json({ ok: true, batch })
    }
    if (action === "batch_dispatch" || action === "batch_delete") {
      const batch = (ops.batches || []).find((b: any) => b.id === body.batch_id)
      if (!batch) return res.status(404).json({ message: "batch not found" })
      if (action === "batch_delete") { ops.batches = ops.batches.filter((b: any) => b.id !== batch.id); log("batch_delete", batch.carrier) }
      else { batch.status = "dispatched"; batch.dispatched_at = new Date().toISOString()
        for (const id of batch.order_ids) { const ord = await om.retrieveOrder(id).catch(() => null); if (!ord) continue
          await om.updateOrders(id, { metadata: { ...(ord.metadata || {}), cod_stage: "dispatched", cod_stage_updated_at: batch.dispatched_at,
            cod_history: [...(ord.metadata?.cod_history || []), { at: batch.dispatched_at, actor, event: "stage", detail: "dispatched" }].slice(-50) } }) }
        log("batch_dispatch", `${batch.carrier} · ${batch.order_ids.length} orders`) }
      await saveOpsState(req.scope, ops); return res.json({ ok: true })
    }
    if (action === "versement_add") {
      const amount = Number(body.amount || 0); if (!(amount > 0)) return res.status(400).json({ message: "amount required" })
      const v = { id: uid("vers"), amount, method: String(body.method || "cash"), reference: String(body.reference || ""),
        note: String(body.note || ""), at: body.at || new Date().toISOString(), by: actor }
      ops.versements = [v, ...(ops.versements || [])].slice(0, 500); log("versement", `${amount} MAD · ${v.method} ${v.reference}`)
      await saveOpsState(req.scope, ops); return res.json({ ok: true, versement: v })
    }
    if (action === "versement_delete") {
      if ((me.perms.ops ?? 0) < 3 && !me.full) return res.status(403).json({ message: "permission denied: ops delete" })
      ops.versements = (ops.versements || []).filter((v: any) => v.id !== body.id); log("versement_delete", String(body.id))
      await saveOpsState(req.scope, ops); return res.json({ ok: true })
    }
    if (action === "blacklist_toggle") {
      const k = String(body.phone || "").replace(/\D/g, ""); if (!k) return res.status(400).json({ message: "phone required" })
      ops.blacklist = ops.blacklist || {}
      if (ops.blacklist[k]) delete ops.blacklist[k]; else ops.blacklist[k] = { reason: String(body.reason || ""), at: new Date().toISOString(), by: actor }
      log("blacklist", k); await saveOpsState(req.scope, ops); return res.json({ ok: true, blacklisted: !!ops.blacklist[k] })
    }
    if (action === "customer_note") {
      const k = String(body.phone || "").replace(/\D/g, ""); if (!k) return res.status(400).json({ message: "phone required" })
      ops.customer_notes = ops.customer_notes || {}; ops.customer_notes[k] = String(body.note || "")
      log("customer_note", k); await saveOpsState(req.scope, ops); return res.json({ ok: true })
    }
    if (action === "templates_save") {
      ops.templates = { ...ops.templates, ...(body.templates || {}) }; log("templates_save", "")
      await saveOpsState(req.scope, ops); return res.json({ ok: true })
    }
    if (action === "cart_contacted") {
      ops.contacted_carts = ops.contacted_carts || {}; ops.contacted_carts[String(body.cart_id)] = new Date().toISOString()
      log("cart_contacted", String(body.cart_id)); await saveOpsState(req.scope, ops); return res.json({ ok: true })
    }
    return res.status(400).json({ message: "unknown action" })
  }
  if ((me.perms.orders ?? 0) < 2) return res.status(403).json({ message: "permission denied: orders" })
  if (mark_sync && (order_id || (Array.isArray(order_ids) && order_ids.length))) {
    const om: any = req.scope.resolve(Modules.ORDER)
    for (const id of (order_ids?.length ? order_ids : [order_id]).slice(0, 100)) {
      const ord = await om.retrieveOrder(id).catch(() => null); if (!ord) continue
      await om.updateOrders(id, { metadata: { ...(ord.metadata || {}), cod_sync_sent_at: new Date().toISOString() } })
    }
    return res.json({ ok: true, marked_sync: true })
  }

  if (Array.isArray(order_ids) && order_ids.length) {
    if (stage && !CONFIRMATION_STAGES.includes(stage)) return res.status(400).json({ message: "invalid stage" })
    const om: any = req.scope.resolve(Modules.ORDER)
    for (const id of order_ids.slice(0, 100)) {
      const ord = await om.retrieveOrder(id).catch(() => null); if (!ord) continue
      const md = { ...(ord.metadata || {}), ...(stage ? { cod_stage: stage } : {}), cod_stage_updated_at: new Date().toISOString(),
        cod_history: [...(ord.metadata?.cod_history || []), { at: new Date().toISOString(), actor: "admin", event: "stage", detail: `bulk → ${stage}` }].slice(-50) }
      await om.updateOrders(id, { metadata: md })
    }
    return res.json({ ok: true, updated: order_ids.length })
  }
  if (!order_id) return res.status(400).json({ message: "order_id required" })
  if (stage && !CONFIRMATION_STAGES.includes(stage)) return res.status(400).json({ message: "invalid stage" })
  const orderModule: any = req.scope.resolve(Modules.ORDER)
  const order = await orderModule.retrieveOrder(order_id)
  const metadata = { ...(order.metadata || {}) }
  const actor = (await currentEmail(req.scope, req)) || "admin"
  const hist = [...(metadata.cod_history || [])]
  if (stage && stage !== metadata.cod_stage) hist.push({ at: new Date().toISOString(), actor, event: "stage", detail: `${metadata.cod_stage || "new"} → ${stage}` })
  if (stage) metadata.cod_stage = stage
  if (call_attempts !== undefined) metadata.cod_call_attempts = Number(call_attempts)
  if (body.call_outcome) { metadata.cod_call_outcome = String(body.call_outcome)
    hist.push({ at: new Date().toISOString(), actor, event: "call", detail: String(body.call_outcome) }) }
  if (body.next_callback !== undefined) metadata.cod_next_callback = body.next_callback || null
  if (body.cancel_reason !== undefined) metadata.cod_cancel_reason = String(body.cancel_reason || "")
  if (notes !== undefined) { metadata.cod_notes = String(notes); hist.push({ at: new Date().toISOString(), actor, event: "note", detail: String(notes).slice(0, 120) }) }
  metadata.cod_history = hist.slice(-50)
  metadata.cod_stage_updated_at = new Date().toISOString()
  await audit(req.scope, req, stage ? "stage" : body.call_outcome ? "call" : "order_update", `#${order.display_id} ${stage || body.call_outcome || ""}`)
  await orderModule.updateOrders(order_id, { metadata })
  res.json({ ok: true, order_id, metadata })
}
