import { createHmac, randomBytes, timingSafeEqual } from "crypto"
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  createProductsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows"
import { askAssistant, SUGGESTIONS, type Snapshot } from "../../../lib/assistant"
import { myPerms } from "../../../lib/roles"
import { audit, getOpsState } from "../../../lib/ops"

/**
 * LAMSA assistant API («مساعد لمسة»).
 *
 * GET  /admin/assistant            -> status, permissions, suggestions
 * POST /admin/assistant { action: "ask", message, lang }
 *      Read-only: intent engine over a snapshot built with module
 *      services + query graph (parameterized filters only, no raw SQL).
 *      Write intents return signed proposed_actions — nothing mutates.
 * POST /admin/assistant { action: "confirm_action", proposal, token }
 *      Executes ONE previously proposed action after the explicit
 *      confirmation click. Token is an HMAC of the proposal (10 min),
 *      permissions are re-checked server-side, payload is re-validated.
 * POST /admin/assistant { action: "settings_save", openai_enabled,
 *      openai_key?, openai_model? }  (assistant level 3)
 *      Optional OpenAI phrasing for free-form questions. OFF by
 *      default; the key is stored server-side in store metadata and
 *      is never returned to the client (only has_key: boolean).
 */

type AssistantSettings = {
  openai_enabled: boolean
  openai_key: string
  openai_model: string
}

async function getAssistantSettings(scope: any): Promise<AssistantSettings> {
  const store: any = scope.resolve(Modules.STORE)
  const stores = await store.listStores().catch(() => [])
  const saved = stores?.[0]?.metadata?.lamsa_assistant || {}
  return {
    openai_enabled: saved.openai_enabled === true,
    openai_key: typeof saved.openai_key === "string" ? saved.openai_key : "",
    openai_model:
      typeof saved.openai_model === "string" && saved.openai_model
        ? saved.openai_model.slice(0, 60)
        : "gpt-4o-mini",
  }
}

async function saveAssistantSettings(scope: any, next: AssistantSettings) {
  const store: any = scope.resolve(Modules.STORE)
  const stores = await store.listStores()
  if (!stores?.length) throw new Error("No store")
  await store.updateStores(stores[0].id, {
    metadata: { ...(stores[0].metadata || {}), lamsa_assistant: next },
  })
}

/* ------------------------- proposal signing ------------------------- */

const PROCESS_SECRET = randomBytes(32).toString("hex")
const signingSecret = () =>
  process.env.JWT_SECRET || process.env.COOKIE_SECRET || PROCESS_SECRET

function signProposal(proposal: any): string {
  const body = Buffer.from(
    JSON.stringify({ proposal, exp: Date.now() + 10 * 60 * 1000 })
  ).toString("base64url")
  const sig = createHmac("sha256", signingSecret()).update(body).digest("base64url")
  return `${body}.${sig}`
}

function verifyProposal(token: string): any | null {
  try {
    const [body, sig] = String(token || "").split(".")
    if (!body || !sig) return null
    const expected = createHmac("sha256", signingSecret()).update(body).digest("base64url")
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"))
    if (!parsed?.proposal || Date.now() > Number(parsed.exp || 0)) return null
    return parsed.proposal
  } catch {
    return null
  }
}

/* --------------------------- data snapshot --------------------------- */

const profitOf = (p: any, price: number | null): number | null => {
  const commission = Number(
    p.metadata?.commission_mad || p.metadata?.benefit_mad || p.metadata?.commission || 0
  )
  if (commission > 0) return commission
  const cost = p.metadata?.cost_mad != null ? Number(p.metadata.cost_mad) : null
  return price != null && cost != null ? price - cost : null
}

async function buildSnapshot(scope: any): Promise<Snapshot> {
  const orderModule: any = scope.resolve(Modules.ORDER)
  const cartModule: any = scope.resolve(Modules.CART)
  const query: any = scope.resolve(ContainerRegistrationKeys.QUERY)

  const [ordersRaw, cartsRaw, productsGraph, stockGraph, opsResult] = await Promise.all([
    orderModule
      .listOrders(
        {},
        { take: 500, order: { created_at: "DESC" }, relations: ["shipping_address", "items", "summary"] }
      )
      .catch(() => []),
    cartModule
      .listCarts(
        {},
        { take: 200, order: { created_at: "DESC" }, relations: ["items", "shipping_address"] }
      )
      .catch(() => []),
    query
      .graph({
        entity: "product",
        fields: [
          "id", "title", "handle", "status", "metadata",
          "variants.id", "variants.title", "variants.manage_inventory",
          "variants.prices.amount", "variants.prices.currency_code",
        ],
        pagination: { take: 300 },
      })
      .catch(() => ({ data: [] })),
    query
      .graph({
        entity: "product",
        fields: [
          "id", "variants.id",
          "variants.inventory_items.inventory.location_levels.stocked_quantity",
          "variants.inventory_items.inventory.location_levels.reserved_quantity",
        ],
        pagination: { take: 300 },
      })
      .catch(() => ({ data: [] })),
    getOpsState(scope).catch(() => ({ state: { versements: [] } })),
  ])

  const stockByVariant: Record<string, number> = {}
  for (const prod of stockGraph.data || []) {
    for (const v of prod.variants || []) {
      const levels = (v.inventory_items || []).flatMap(
        (ii: any) => ii.inventory?.location_levels || []
      )
      if (!levels.length) continue
      stockByVariant[v.id] = levels.reduce(
        (a: number, l: any) =>
          a + Number(l.stocked_quantity || 0) - Number(l.reserved_quantity || 0),
        0
      )
    }
  }

  const products = (productsGraph.data || []).map((p: any) => {
    const variants = (p.variants || []).map((v: any) => {
      const mad = (v.prices || []).find((x: any) => x.currency_code === "mad")
      return {
        id: v.id,
        title: v.title || "",
        manage_inventory: v.manage_inventory !== false,
        price_mad: mad ? Number(mad.amount) : null,
        stock: stockByVariant[v.id] ?? null,
      }
    })
    const prices = variants.map((v: any) => v.price_mad).filter((x: any) => x != null)
    const price = prices.length ? Math.min(...prices) : null
    const stocks = variants.map((v: any) => v.stock).filter((x: any) => x != null)
    return {
      id: p.id,
      title: p.title,
      handle: p.handle || "",
      status: p.status,
      metadata: p.metadata || {},
      price_mad: price,
      profit_mad: profitOf(p, price),
      stock: stocks.length ? stocks.reduce((a: number, b: number) => a + b, 0) : null,
      variants,
    }
  })

  const orders = (ordersRaw || []).map((o: any) => ({
    id: o.id,
    display_id: o.display_id,
    stage: o.metadata?.cod_stage || "new",
    total: Number(o.total ?? o.summary?.current_order_total ?? 0),
    shipping: Number(o.shipping_total ?? 0),
    created_at: o.created_at,
    stage_updated_at: o.metadata?.cod_stage_updated_at || o.updated_at || o.created_at,
    name: [o.shipping_address?.first_name, o.shipping_address?.last_name]
      .filter(Boolean)
      .join(" "),
    phone: o.metadata?.cod_phone || o.shipping_address?.phone || "",
    city: o.shipping_address?.city || "",
    items: (o.items || []).map((i: any) => ({
      product_id: i.product_id || null,
      title: i.title || i.product_title || "",
      quantity: Number(i.quantity || 1),
      unit_price: Number(i.unit_price || 0),
    })),
  }))

  const abandoned_carts = (cartsRaw || [])
    .filter((c: any) => (c.items?.length || 0) > 0 && !c.completed_at)
    .map((c: any) => ({
      id: c.id,
      name: [c.shipping_address?.first_name, c.shipping_address?.last_name]
        .filter(Boolean)
        .join(" "),
      phone: c.shipping_address?.phone || c.metadata?.phone || c.metadata?.cod_phone || "",
      items_label: (c.items || [])
        .map((i: any) => `${i.title || i.product_title || "منتج"} ×${i.quantity || 1}`)
        .join("، "),
      subtotal: (c.items || []).reduce(
        (a: number, i: any) => a + Number(i.unit_price || 0) * Number(i.quantity || 1),
        0
      ),
      created_at: c.created_at,
    }))

  const deliveredCash = orders
    .filter((o: any) => o.stage === "delivered")
    .reduce((a: number, o: any) => a + o.total, 0)
  const inTransit = orders
    .filter((o: any) => ["confirmed", "ready_to_ship", "dispatched"].includes(o.stage))
    .reduce((a: number, o: any) => a + o.total, 0)
  const versed = ((opsResult as any).state?.versements || []).reduce(
    (a: number, v: any) => a + Number(v.amount || 0),
    0
  )

  return {
    now: new Date().toISOString(),
    orders,
    products,
    abandoned_carts,
    cash: {
      delivered_cash: deliveredCash,
      versed,
      balance_due: deliveredCash - versed,
      in_transit: inTransit,
    },
  }
}

/* --------------------- optional OpenAI phrasing --------------------- */

/** Only for free-form questions the rule engine cannot answer, and only
 * when the owner enabled it. Grounded in a facts summary; the rule
 * engine stays authoritative for every number it can compute itself. */
async function openAiAnswer(
  settings: AssistantSettings,
  snap: Snapshot,
  message: string,
  lang: string
): Promise<string | null> {
  if (!settings.openai_enabled || !settings.openai_key) return null
  const stageCounts: Record<string, number> = {}
  for (const o of snap.orders) stageCounts[o.stage] = (stageCounts[o.stage] || 0) + 1
  const facts = {
    orders_total: snap.orders.length,
    stage_counts: stageCounts,
    products_total: snap.products.length,
    products_published: snap.products.filter((p) => p.status === "published").length,
    low_stock: snap.products
      .filter((p) => p.status === "published" && p.stock != null && p.stock <= 5)
      .slice(0, 10)
      .map((p) => ({ title: p.title, stock: p.stock })),
    abandoned_carts: snap.abandoned_carts.length,
    cash: snap.cash,
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.openai_key}`,
      },
      body: JSON.stringify({
        model: settings.openai_model,
        temperature: 0.2,
        max_tokens: 500,
        messages: [
          {
            role: "system",
            content:
              "You are the LAMSA store assistant. Answer ONLY from the JSON facts provided; never invent numbers. " +
              (lang === "fr"
                ? "Answer in French."
                : "Answer in Moroccan Darija written in Arabic script.") +
              " Be brief and concrete. You cannot perform actions; if asked to change something, say it needs the confirmation buttons.",
          },
          {
            role: "user",
            content: `Facts: ${JSON.stringify(facts)}\n\nQuestion: ${message}`,
          },
        ],
      }),
    })
    if (!r.ok) return null
    const data: any = await r.json().catch(() => null)
    const text = data?.choices?.[0]?.message?.content
    return typeof text === "string" && text.trim() ? text.trim().slice(0, 2000) : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/* ------------------------------ handlers ------------------------------ */

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const me = await myPerms(req.scope, req)
  if ((me.perms.assistant ?? 0) < 1)
    return res.status(403).json({ message: "permission denied: assistant" })
  const settings = await getAssistantSettings(req.scope)
  res.json({
    ok: true,
    engine: settings.openai_enabled && settings.openai_key ? "rules+openai" : "rules",
    openai: {
      enabled: settings.openai_enabled,
      has_key: !!settings.openai_key,
      model: settings.openai_model,
    },
    can_write:
      (me.perms.assistant ?? 0) >= 2 && (me.perms.products_stock ?? 0) >= 2,
    can_settings: (me.perms.assistant ?? 0) >= 3,
    suggestions: SUGGESTIONS,
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const me = await myPerms(req.scope, req)
  const body: any = req.body || {}

  if (body.action === "settings_save") {
    if ((me.perms.assistant ?? 0) < 3)
      return res.status(403).json({ message: "permission denied: assistant settings" })
    const current = await getAssistantSettings(req.scope)
    const next: AssistantSettings = {
      openai_enabled: body.openai_enabled === true,
      openai_key:
        body.openai_key === null
          ? ""
          : typeof body.openai_key === "string" && body.openai_key.trim()
            ? body.openai_key.trim().slice(0, 200)
            : current.openai_key,
      openai_model:
        typeof body.openai_model === "string" && body.openai_model.trim()
          ? body.openai_model.trim().slice(0, 60)
          : current.openai_model,
    }
    await saveAssistantSettings(req.scope, next)
    await audit(req.scope, req, "assistant_settings",
      `openai ${next.openai_enabled ? "on" : "off"} model=${next.openai_model} key=${next.openai_key ? "set" : "none"}`)
    return res.json({
      ok: true,
      openai: { enabled: next.openai_enabled, has_key: !!next.openai_key, model: next.openai_model },
    })
  }

  if ((me.perms.assistant ?? 0) < 1)
    return res.status(403).json({ message: "permission denied: assistant" })

  if (body.action === "ask") {
    const message = String(body.message || "").slice(0, 500)
    if (!message.trim()) return res.status(400).json({ message: "message required" })
    const snap = await buildSnapshot(req.scope)
    const result = askAssistant(snap, message, String(body.lang || "ar"))
    let text = result.text
    let engine = "rules"
    if (result.intent === "unknown") {
      const settings = await getAssistantSettings(req.scope)
      const ai = await openAiAnswer(settings, snap, message, result.lang)
      if (ai) {
        text = ai
        engine = "openai"
      }
    }
    const canWrite =
      (me.perms.assistant ?? 0) >= 2 && (me.perms.products_stock ?? 0) >= 2
    const proposed = result.proposed_actions.map((p) => ({
      ...p,
      token: canWrite ? signProposal(p) : null,
    }))
    if (proposed.length && !canWrite) {
      text +=
        result.lang === "ar"
          ? "\n⚠️ ما عندكش صلاحية التبديل (خاص assistant + products_stock مستوى 2) — التأكيد معطّل."
          : "\n⚠️ Pas de permission de modification (assistant + products_stock niveau 2 requis) — confirmation désactivée."
    }
    return res.json({
      ok: true,
      intent: result.intent,
      lang: result.lang,
      engine,
      text,
      facts: result.facts,
      proposed_actions: proposed,
      suggestions: SUGGESTIONS[result.lang],
    })
  }

  if (body.action === "confirm_action") {
    if ((me.perms.assistant ?? 0) < 2 || (me.perms.products_stock ?? 0) < 2)
      return res.status(403).json({ message: "permission denied: assistant write" })
    const proposal = verifyProposal(String(body.token || ""))
    if (!proposal)
      return res.status(400).json({
        message: "invalid_or_expired_proposal",
        message_ar: "سالات صلاحية التأكيد ولا تبدلات — عاود طلب التبديل من المساعد.",
      })
    const payload = proposal.payload || {}
    const query: any = req.scope.resolve(ContainerRegistrationKeys.QUERY)

    if (proposal.type === "create_draft_product") {
      const title = String(payload.title || "").trim().slice(0, 120)
      const price = Math.round(Number(payload.price_mad))
      if (!title || !(price > 0) || price > 1000000)
        return res.status(400).json({ message: "invalid draft payload" })
      const [{ data: shippingProfiles }, { data: salesChannels }] = await Promise.all([
        query.graph({ entity: "shipping_profile", fields: ["id"] }).catch(() => ({ data: [] })),
        query.graph({ entity: "sales_channel", fields: ["id"] }).catch(() => ({ data: [] })),
      ])
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40)
        .replace(/-+$/g, "")
      const handle = ["lamsa", slug, Date.now().toString(36)]
        .filter(Boolean)
        .join("-")
      const { result } = await createProductsWorkflow(req.scope).run({
        input: {
          products: [
            {
              title,
              handle,
              status: ProductStatus.DRAFT,
              shipping_profile_id: shippingProfiles[0]?.id,
              metadata: { source: "lamsa_assistant", created_via: "assistant" },
              options: [{ title: "المقاس", values: ["Default"] }],
              variants: [
                {
                  title: "Default",
                  options: { "المقاس": "Default" },
                  manage_inventory: true,
                  prices: [{ amount: price, currency_code: "mad" }],
                },
              ],
              sales_channels: salesChannels[0] ? [{ id: salesChannels[0].id }] : undefined,
            } as any,
          ],
        },
      })
      const created = (result as any)?.[0] || result
      await audit(req.scope, req, "assistant_create_draft", `${title} · ${price} MAD`)
      return res.json({
        ok: true,
        action: proposal.type,
        product_id: created?.id || null,
        message_ar: `تخلق المنتج المسودة «${title}» بثمن ${price} د.م. — مازال ما تنشرش، كمّل الصور والوصف من صفحة المنتجات.`,
        message_fr: `Brouillon « ${title} » créé à ${price} DH — non publié, complétez photos et description.`,
      })
    }

    if (proposal.type === "set_stock") {
      const variantId = String(payload.variant_id || "")
      const quantity = Math.max(0, Math.round(Number(payload.quantity)))
      if (!variantId || !Number.isFinite(quantity) || quantity > 100000)
        return res.status(400).json({ message: "invalid stock payload" })
      const { data } = await query
        .graph({
          entity: "product_variant",
          fields: [
            "id", "title", "product.title",
            "inventory_items.inventory.id",
            "inventory_items.inventory.location_levels.location_id",
          ],
          filters: { id: variantId },
        })
        .catch(() => ({ data: [] }))
      const variant = (data || [])[0]
      const item = variant?.inventory_items?.[0]?.inventory
      if (!item?.id)
        return res.status(404).json({
          message: "inventory item not found for variant",
          message_ar: "ما لقيتش الستوك ديال هاد المقاس — يمكن منتج أفيلييت.",
        })
      const inventory: any = req.scope.resolve(Modules.INVENTORY)
      const level = (item.location_levels || [])[0]
      if (level?.location_id) {
        await inventory.updateInventoryLevels([
          { inventory_item_id: item.id, location_id: level.location_id, stocked_quantity: quantity },
        ])
      } else {
        const stockLocation: any = req.scope.resolve(Modules.STOCK_LOCATION)
        const locations = await stockLocation.listStockLocations({}, { take: 1 }).catch(() => [])
        if (!locations?.[0]?.id) return res.status(400).json({ message: "no stock location" })
        await inventory.createInventoryLevels([
          { inventory_item_id: item.id, location_id: locations[0].id, stocked_quantity: quantity },
        ])
      }
      await audit(req.scope, req, "assistant_stock_set",
        `${variant.product?.title || variant.title || variantId} = ${quantity}`)
      return res.json({
        ok: true,
        action: proposal.type,
        variant_id: variantId,
        quantity,
        message_ar: `تبدل الستوك ديال «${variant.product?.title || ""}» ل ${quantity}.`,
        message_fr: `Stock de « ${variant.product?.title || ""} » mis à ${quantity}.`,
      })
    }

    if (proposal.type === "set_price") {
      const variantId = String(payload.variant_id || "")
      const amount = Math.round(Number(payload.amount))
      if (!variantId || !(amount > 0) || amount > 1000000)
        return res.status(400).json({ message: "invalid price payload" })
      const { data } = await query
        .graph({
          entity: "product_variant",
          fields: ["id", "title", "product.title"],
          filters: { id: variantId },
        })
        .catch(() => ({ data: [] }))
      const variant = (data || [])[0]
      if (!variant) return res.status(404).json({ message: "variant not found" })
      await updateProductVariantsWorkflow(req.scope).run({
        input: {
          product_variants: [
            { id: variantId, prices: [{ amount, currency_code: "mad" }] },
          ],
        } as any,
      })
      await audit(req.scope, req, "assistant_price_set",
        `${variant.product?.title || variant.title || variantId} = ${amount} MAD`)
      return res.json({
        ok: true,
        action: proposal.type,
        variant_id: variantId,
        amount,
        message_ar: `تبدل ثمن «${variant.product?.title || ""}» ل ${amount} د.م.`,
        message_fr: `Prix de « ${variant.product?.title || ""} » mis à ${amount} DH.`,
      })
    }

    return res.status(400).json({ message: "unknown proposal type" })
  }

  return res.status(400).json({ message: "unknown action" })
}
