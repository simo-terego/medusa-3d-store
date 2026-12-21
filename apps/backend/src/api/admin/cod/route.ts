import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules, ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { COD_ZONES, FREE_SHIPPING_THRESHOLD_MAD, LOYALTY, CONFIRMATION_STAGES } from "../../../lib/cod-config"
import {
  rankConfirmationQueue,
  recoveryDiscountLabel,
  recoveryResumePath,
  renderTemplate,
  sanitizeRecoveryConfig,
  STAGE_TEMPLATE,
  type RecoveryConfig,
} from "../../../lib/cod-growth"
import { myPerms, currentEmail } from "../../../lib/roles"
import { getOpsState, saveOpsState, audit, uid } from "../../../lib/ops"

/** Create the abandoned-cart recovery promotion if missing (idempotent).
 * If the code already exists with a different value/type we report the
 * mismatch instead of silently changing a live promotion. */
async function ensureRecoveryPromo(scope: any, cfg: RecoveryConfig) {
  const query: any = scope.resolve(ContainerRegistrationKeys.QUERY)
  let promos: any[] = []
  try {
    const { data } = await query.graph({
      entity: "promotion",
      fields: ["id", "code", "status", "application_method.type", "application_method.value"],
    })
    promos = data || []
  } catch {
    const { data } = await query.graph({ entity: "promotion", fields: ["id", "code", "status"] }).catch(() => ({ data: [] }))
    promos = data || []
  }
  const existing = promos.find((p: any) => String(p.code || "").toUpperCase() === cfg.code)
  if (existing) {
    const am = existing.application_method || {}
    const mismatch =
      (am.type && am.type !== cfg.type) ||
      (am.value != null && Number(am.value) !== cfg.value)
    return { code: cfg.code, exists: true, created: false, status: existing.status || "",
      mismatch: !!mismatch,
      note: mismatch
        ? "الكود موجود بقيمة مختلفة — بدّل القيمة في Promotions ولا ختار كود جديد"
        : "الكود موجود وجاهز" }
  }
  await createPromotionsWorkflow(scope).run({
    input: {
      promotionsData: [
        {
          code: cfg.code,
          type: "standard",
          status: "active",
          is_automatic: false,
          application_method: {
            type: cfg.type,
            target_type: "items",
            allocation: "across",
            value: cfg.value,
            currency_code: "mad",
          },
        } as any,
      ],
    },
  })
  return { code: cfg.code, exists: true, created: true, status: "active", mismatch: false, note: "تخلق الكود" }
}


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
  const carts = await cartModule.listCarts({}, { take: 200, order: { created_at: "DESC" }, relations: ["items", "shipping_address"] }).catch(() => [])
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
      batch_id: o.metadata?.cod_batch_id || null, source: o.metadata?.cod_source || o.metadata?.source || (o.metadata?.pos ? "POS" : "store"), name: [o.shipping_address?.first_name, o.shipping_address?.last_name].filter(Boolean).join(" "),
      attribution: {
        utm_source: o.metadata?.utm_source || "", utm_medium: o.metadata?.utm_medium || "",
        utm_campaign: o.metadata?.utm_campaign || "", utm_content: o.metadata?.utm_content || "",
        utm_term: o.metadata?.utm_term || "", lp_handle: o.metadata?.lp_handle || "",
        recovery_code: o.metadata?.recovery_code || "",
      },
      created_at: o.created_at, stage_updated_at: o.metadata?.cod_stage_updated_at || o.updated_at || o.created_at,
      item_units: (o.items||[]).reduce((a:number,i:any)=>a+Number(i.quantity||1),0),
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
  // Real carts only: open carts with items (recovery queue) plus completed
  // carts that were flagged/contacted for recovery (recovered proof).
  const cartRow = (c: any) => {
    const items = (c.items || []).map((i: any) => ({
      title: i.title || i.product_title || "منتج",
      quantity: Number(i.quantity || 1),
      unit_price: Number(i.unit_price || 0),
    }))
    return {
      id: c.id,
      email: c.email || "",
      phone: c.shipping_address?.phone || c.metadata?.phone || c.metadata?.cod_phone || "",
      name: [c.shipping_address?.first_name, c.shipping_address?.last_name].filter(Boolean).join(" "),
      city: c.shipping_address?.city || "",
      items: items.length,
      item_units: items.reduce((a: number, i: any) => a + i.quantity, 0),
      item_details: items,
      items_label: items.map((i: any) => `${i.title} ×${i.quantity}`).join("، "),
      subtotal: items.reduce((a: number, i: any) => a + i.unit_price * i.quantity, 0),
      created_at: c.created_at,
      updated_at: c.updated_at || c.created_at,
      completed_at: c.completed_at || null,
      recovery_due: !!c.metadata?.recovery_due,
      recovery_flagged_at: c.metadata?.recovery_flagged_at || null,
      recovery_status_meta: c.metadata?.recovery_status || "",
      recovery_contacted_at: c.metadata?.recovery_contacted_at || null,
      recovery_code: c.metadata?.recovery_code || "",
      utm_source: c.metadata?.utm_source || "",
      utm_campaign: c.metadata?.utm_campaign || "",
      lp_handle: c.metadata?.lp_handle || "",
    }
  }
  let abandoned = carts
    .filter((c: any) => (c.items?.length || 0) > 0 && (!c.completed_at || c.metadata?.recovery_due || c.metadata?.recovery_contacted_at || c.metadata?.recovery_status))
    .map(cartRow)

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
  // Smart confirmation queue: unconfirmed orders ranked by confirmation
  // probability from real signals (see lib/cod-growth). `reminders` keeps
  // the old field name for compatibility, now in ranked order.
  const now = Date.now()
  const { state: ops } = await getOpsState(req.scope)
  const phoneHist: Record<string, any> = {}
  const cityHist: Record<string, any> = {}
  for (const o of orderRows) {
    const k = String(o.phone || "").replace(/\D/g, "")
    if (k) {
      phoneHist[k] = phoneHist[k] || { orders: 0, delivered: 0, cancelled: 0, returned: 0 }
      phoneHist[k].orders++
      if (o.stage === "delivered") phoneHist[k].delivered++
      if (o.stage === "cancelled") phoneHist[k].cancelled++
      if (o.stage === "returned") phoneHist[k].returned++
    }
    if (o.city) {
      cityHist[o.city] = cityHist[o.city] || { orders: 0, confirmed_or_delivered: 0 }
      cityHist[o.city].orders++
      if (["confirmed", "ready_to_ship", "dispatched", "delivered"].includes(o.stage))
        cityHist[o.city].confirmed_or_delivered++
    }
  }
  const recoveryCfg = sanitizeRecoveryConfig(ops.recovery)
  const storefrontUrl = String(process.env.STOREFRONT_URL || process.env.NEXT_PUBLIC_BASE_URL || "").replace(/\/$/, "")
  const confirmationQueue = rankConfirmationQueue(
    orderRows.map((o: any) => {
      const k = String(o.phone || "").replace(/\D/g, "")
      return {
        ...o,
        phone_history: { ...(phoneHist[k] || { orders: 1 }), blacklisted: !!(k && ops.blacklist?.[k]) },
        city_history: cityHist[o.city] || { orders: 0, confirmed_or_delivered: 0 },
        wa_template_key: STAGE_TEMPLATE[o.stage] || "confirm",
      }
    }),
    now
  ).map((o: any) => ({
    ...o,
    wa_message: renderTemplate(ops.templates?.[o.wa_template_key] || "", {
      name: o.name || "زبون", id: o.display_id, total: `${Number(o.total || 0).toLocaleString("fr-MA")} د.م.`,
      city: o.city, items: (o.items || []).join("، "), phone: o.phone,
    }),
  }))
  const reminders = confirmationQueue
  // Live alerts: new orders, unconfirmed >2h, out/low stock, abandoned carts >1h.
  const alerts: any[] = []
  for (const o of orderRows.filter((x: any) => x.stage === "new").slice(0, 10))
    alerts.push({ type: "new_order", id: o.id, display_id: o.display_id, name: o.name, city: o.city, total: o.total, phone: o.phone, at: o.created_at })
  for (const o of reminders.filter((x: any) => x.age_hours >= 2).slice(0, 10))
    alerts.push({ type: "unconfirmed", id: o.id, display_id: o.display_id, name: o.name, age_hours: o.age_hours, call_attempts: o.call_attempts, phone: o.phone, total: o.total, confirm_score: o.confirm_score, confirm_rank: o.confirm_rank, at: o.created_at })
  for (const p of productRows.filter((x: any) => x.status === "published" && x.stock != null && x.stock <= 5))
    alerts.push({ type: p.stock <= 0 ? "out_of_stock" : "low_stock", id: p.id, title: p.title, stock: p.stock })
  for (const c of abandoned.filter((x: any) => !x.completed_at && now - new Date(x.created_at).getTime() > 3600000).slice(0, 10))
    alerts.push({ type: "abandoned_cart", id: c.id, phone: c.phone, email: c.email, items: c.items, subtotal: c.subtotal, at: c.created_at })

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
  // Abandoned-cart recovery queue: status from ops marks + cart metadata +
  // real completion. Nothing is auto-sent; admin clicks the wa.me link.
  abandoned = abandoned.map((c: any) => {
    const mark = ops.recovery_carts?.[c.id] || {}
    const contactedAt = mark.contacted_at || ops.contacted_carts?.[c.id] || c.recovery_contacted_at || null
    const status = c.completed_at || mark.status === "recovered" || c.recovery_status_meta === "recovered"
      ? "recovered"
      : contactedAt || mark.status === "contacted" || c.recovery_status_meta === "contacted"
        ? "contacted"
        : "pending"
    const resumePath = recoveryResumePath(c.id, recoveryCfg.code)
    return {
      ...c,
      age_hours: Math.round(((now - new Date(c.created_at).getTime()) / 3600000) * 10) / 10,
      recovery_status: status,
      contacted_at: contactedAt,
      recovered_at: mark.recovered_at || c.completed_at || null,
      resume_path: resumePath,
      resume_url: storefrontUrl ? `${storefrontUrl}${resumePath}` : "",
      promo_code: recoveryCfg.code,
      discount_label: recoveryDiscountLabel(recoveryCfg),
      wa_message: renderTemplate(ops.templates?.recovery || "", {
        name: c.name || "زبون", items: c.items_label, total: `${Number(c.subtotal || 0).toLocaleString("fr-MA")} د.م.`,
        city: c.city, phone: c.phone, code: recoveryCfg.code,
        discount: recoveryDiscountLabel(recoveryCfg),
        link: storefrontUrl ? `${storefrontUrl}${resumePath}` : resumePath,
      }),
    }
  }).sort((a: any, b: any) =>
    (a.recovery_status === "pending" ? 0 : a.recovery_status === "contacted" ? 1 : 2) -
      (b.recovery_status === "pending" ? 0 : b.recovery_status === "contacted" ? 1 : 2) ||
    b.subtotal - a.subtotal)
  const recovery = {
    config: recoveryCfg,
    discount_label: recoveryDiscountLabel(recoveryCfg),
    storefront_url: storefrontUrl,
    stats: {
      pending: abandoned.filter((c: any) => c.recovery_status === "pending" && !c.completed_at).length,
      contacted: abandoned.filter((c: any) => c.recovery_status === "contacted").length,
      recovered: abandoned.filter((c: any) => c.recovery_status === "recovered").length,
      pending_value_mad: abandoned
        .filter((c: any) => c.recovery_status === "pending" && !c.completed_at)
        .reduce((a: number, c: any) => a + Number(c.subtotal || 0), 0),
      with_phone: abandoned.filter((c: any) => c.phone && !c.completed_at).length,
    },
  }
  // Cash reconciliation: delivered COD cash vs versements recorded.
  const versed = (ops.versements || []).reduce((a: number, v: any) => a + Number(v.amount || 0), 0)
  const cash = { delivered_cash: deliveredTotal, versed, balance_due: deliveredTotal - versed,
    in_transit: pendingCash, versements: ops.versements || [] }
  res.json({ ops: { batches: ops.batches || [], audit: (ops.audit || []).slice(0, 80), templates: ops.templates,
      blacklist: ops.blacklist || {}, contacted_carts: ops.contacted_carts || {},
      recovery: recoveryCfg, recovery_carts: ops.recovery_carts || {} },
    cash, sync_queue: syncQueue, affiliate, reminders, confirmation_queue: confirmationQueue, recovery, alerts, stages: CONFIRMATION_STAGES, stage_counts: stageCounts, orders: orderRows,
    ledger: { delivered_total: deliveredTotal, delivered_shipping: deliveredShipping,
      cash_to_collect: pendingCash, net_after_shipping: deliveredTotal - deliveredShipping },
    products: productRows, abandoned_carts: abandoned, analytics: { days, rates, top_products: topProducts, top_cities: topCities }, customers, low_stock: lowStock,
    settings: { zones: COD_ZONES, free_shipping_threshold_mad: FREE_SHIPPING_THRESHOLD_MAD, stockdyali_shipping_included: true, affiliate_shipping_included: true, loyalty: LOYALTY, recovery: recoveryCfg, storefront_url: storefrontUrl,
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
    if (action === "cart_contacted" || action === "cart_recovery_status") {
      const cartId = String(body.cart_id || "")
      if (!cartId) return res.status(400).json({ message: "cart_id required" })
      const status = ["contacted", "recovered", "pending"].includes(body.status) ? body.status : "contacted"
      const at = new Date().toISOString()
      ops.contacted_carts = ops.contacted_carts || {}
      ops.recovery_carts = ops.recovery_carts || {}
      if (status === "pending") {
        delete ops.contacted_carts[cartId]
        delete ops.recovery_carts[cartId]
      } else {
        if (status === "contacted") ops.contacted_carts[cartId] = at
        ops.recovery_carts[cartId] = {
          ...(ops.recovery_carts[cartId] || {}),
          status,
          by: actor,
          ...(status === "contacted" ? { contacted_at: at } : { recovered_at: at }),
        }
      }
      // Mirror onto cart metadata so the job/storefront see the same state.
      try {
        const cm: any = req.scope.resolve(Modules.CART)
        const cart = await cm.retrieveCart(cartId).catch(() => null)
        if (cart) {
          await cm.updateCarts(cartId, {
            metadata: {
              ...(cart.metadata || {}),
              recovery_status: status,
              ...(status === "contacted" ? { recovery_contacted_at: at } : {}),
              ...(status === "recovered" ? { recovery_recovered_at: at } : {}),
            },
          })
        }
      } catch { /* ops mark above is the source of truth */ }
      log("cart_recovery_status", `${cartId} → ${status}`)
      await saveOpsState(req.scope, ops); return res.json({ ok: true, cart_id: cartId, status })
    }
    if (action === "recovery_config_save" || action === "recovery_promo_ensure") {
      if (action === "recovery_config_save") {
        ops.recovery = sanitizeRecoveryConfig(body.recovery || {})
        log("recovery_config", `${ops.recovery.code} ${ops.recovery.type} ${ops.recovery.value}`)
        await saveOpsState(req.scope, ops)
      }
      const cfg = sanitizeRecoveryConfig(ops.recovery)
      if (!cfg.enabled) return res.json({ ok: true, recovery: cfg, promo: null, note: "الاسترجاع طافي" })
      try {
        const promo = await ensureRecoveryPromo(req.scope, cfg)
        log("recovery_promo", `${promo.code} ${promo.created ? "created" : "exists"}${promo.mismatch ? " mismatch" : ""}`)
        await saveOpsState(req.scope, ops)
        return res.json({ ok: true, recovery: cfg, promo })
      } catch (e: any) {
        return res.status(500).json({ ok: false, recovery: cfg, message: `promo: ${String(e?.message || e).slice(0, 200)}` })
      }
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
