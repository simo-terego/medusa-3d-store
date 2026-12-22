/**
 * LAMSA assistant («مساعد لمسة») — local rule/intent engine.
 *
 * No external AI key is required: questions in Darija (Arabic script) or
 * French are matched to intents and answered with real numbers computed
 * from a read-only snapshot of Medusa data (orders, products, stock,
 * carts, cash) built by the API route through module services and the
 * query graph with parameterized filters only — never raw SQL, never
 * user-supplied queries.
 *
 * Write intents (draft product, set stock, set price) only PROPOSE an
 * action here. The route signs the proposal and executes it solely after
 * an explicit confirmation click, re-checking role permissions.
 */

export type AssistantLang = "ar" | "fr"
export type ProposedAction = {
  type: "create_draft_product" | "set_stock" | "set_price"
  label_ar: string
  label_fr: string
  payload: Record<string, any>
}
export type AssistantAnswer = {
  intent: string
  lang: AssistantLang
  text: string
  facts: Record<string, any>
  proposed_actions: ProposedAction[]
}

export type Snapshot = {
  now: string
  orders: any[]
  products: any[]
  abandoned_carts: any[]
  cash: { delivered_cash: number; versed: number; balance_due: number; in_transit: number }
}

export const SUGGESTIONS: Record<AssistantLang, string[]> = {
  ar: [
    "شحال ربحنا اليوم؟",
    "شحال ربحنا هاد السيمانة؟",
    "شنو أكثر منتج كيتباع؟",
    "شنو قرب يسالي الستوك؟",
    "شحال طلبات جديدة غير مؤكدة؟",
    "اقترح شنو ندير اليوم",
    "شحال في الكيس وباقي يتفرسا؟",
    "شنو هي السلال المتروكة؟",
  ],
  fr: [
    "Combien on a gagné aujourd'hui ?",
    "Combien cette semaine ?",
    "Quel est le produit le plus vendu ?",
    "Quels produits sont presque en rupture ?",
    "Combien de commandes non confirmées ?",
    "Propose quoi faire aujourd'hui",
    "Combien dans la caisse ?",
    "Quels paniers abandonnés ?",
  ],
}

const TZ = "Africa/Casablanca"

/** Normalize Arabic/French text for intent matching (not for display). */
export function normalizeText(raw: string): string {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // latin accents
    .replace(/[ً-ٰٟ]/g, "") // arabic diacritics
    .replace(/ـ/g, "")
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[؟?!.,،؛:;«»"'()[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function detectLang(message: string, fallback: string): AssistantLang {
  if (/[؀-ۿ]/.test(message)) return "ar"
  if (/\b(combien|quel|quelle|produit|commande|stock|caisse|aujourd|semaine|mois|gagne|vendu|rupture|panier|propose|cherche|prix|client)\b/i.test(message))
    return "fr"
  return fallback === "fr" ? "fr" : "ar"
}

type Period = "today" | "yesterday" | "week" | "month" | "all"
function detectPeriod(n: string): Period {
  if (/(البارح|امس|hier)/.test(n)) return "yesterday"
  if (/(السيمانه|الاسبوع|اسبوع|semaine)/.test(n)) return "week"
  if (/(الشهر|شهر|mois)/.test(n)) return "month"
  if (/(اليوم|aujourd|jour)/.test(n)) return "today"
  return "all"
}

/** Start of the current day in Africa/Casablanca, as a UTC instant. */
export function tzDayStart(now: Date, offsetDays = 0): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0)
  // Casablanca is UTC+1 year-round (Ramadan pause aside); resolve the real
  // offset by formatting a probe instant instead of hard-coding it.
  const probe = Date.UTC(get("year"), get("month") - 1, get("day"), 12, 0, 0)
  const localHour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false })
      .format(new Date(probe))
  )
  const offsetMs = (localHour - 12) * 3600000
  return new Date(Date.UTC(get("year"), get("month") - 1, get("day") + offsetDays) - offsetMs)
}

function periodRange(period: Period, now: Date): { from: Date; to: Date } | null {
  if (period === "all") return null
  if (period === "today") return { from: tzDayStart(now), to: now }
  if (period === "yesterday") return { from: tzDayStart(now, -1), to: tzDayStart(now) }
  if (period === "week") return { from: tzDayStart(now, -6), to: now }
  return { from: tzDayStart(now, -29), to: now }
}

const PERIOD_LABEL: Record<AssistantLang, Record<Period, string>> = {
  ar: { today: "اليوم", yesterday: "البارح", week: "هاد السيمانة (آخر 7 أيام)", month: "هاد الشهر (آخر 30 يوم)", all: "من الأول" },
  fr: { today: "aujourd'hui", yesterday: "hier", week: "cette semaine (7 derniers jours)", month: "ce mois (30 derniers jours)", all: "depuis le début" },
}

export const money = (n: any, lang: AssistantLang = "ar") =>
  `${Number(n || 0).toLocaleString("fr-MA", { maximumFractionDigits: 0 })} ${lang === "ar" ? "د.م." : "DH"}`

const stageOf = (o: any) => o.stage || "new"
const inRange = (iso: any, r: { from: Date; to: Date } | null) => {
  if (!r) return true
  const t = new Date(iso).getTime()
  return Number.isFinite(t) && t >= r.from.getTime() && t <= r.to.getTime()
}

/** Profit of one order from product profit/unit (commission or price-cost). */
function orderProfit(o: any, prodById: Map<string, any>, prodByTitle: Map<string, any>) {
  let profit = 0
  let unknownUnits = 0
  for (const it of o.items || []) {
    const prod =
      (it.product_id && prodById.get(it.product_id)) ||
      prodByTitle.get(normalizeText(it.title || ""))
    const qty = Number(it.quantity || 1)
    if (!prod || prod.profit_mad == null) unknownUnits += qty
    else profit += Number(prod.profit_mad) * qty
  }
  return { profit, unknownUnits }
}

function productMaps(snap: Snapshot) {
  const byId = new Map<string, any>()
  const byTitle = new Map<string, any>()
  for (const p of snap.products) {
    byId.set(p.id, p)
    byTitle.set(normalizeText(p.title || ""), p)
  }
  return { byId, byTitle }
}

/** Fuzzy product lookup by title tokens; returns best matches first. */
export function findProducts(snap: Snapshot, query: string, limit = 5) {
  const q = normalizeText(query)
  if (!q) return []
  const tokens = q.split(" ").filter((t) => t.length > 1)
  const scored = snap.products
    .map((p) => {
      const title = normalizeText(p.title || "")
      const handle = normalizeText(String(p.handle || "").replace(/-/g, " "))
      let score = 0
      if (title === q) score += 100
      if (title.includes(q)) score += 50
      for (const t of tokens) {
        if (title.includes(t)) score += 10
        else if (handle.includes(t)) score += 4
      }
      return { p, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((x) => x.p)
}

const STAGE_AR: Record<string, string> = {
  new: "جديد", calling: "كنعيطو", confirmed: "تأكد", ready_to_ship: "جاهز",
  dispatched: "تصيفط", delivered: "توصل", returned: "رجع", cancelled: "تلغى",
}
const STAGE_FR: Record<string, string> = {
  new: "nouveau", calling: "appels", confirmed: "confirmé", ready_to_ship: "prêt",
  dispatched: "expédié", delivered: "livré", returned: "retourné", cancelled: "annulé",
}
const stageLabel = (s: string, lang: AssistantLang) =>
  (lang === "ar" ? STAGE_AR : STAGE_FR)[s] || s

function answer(
  intent: string, lang: AssistantLang, text: string,
  facts: Record<string, any> = {}, proposed: ProposedAction[] = []
): AssistantAnswer {
  return { intent, lang, text, facts, proposed_actions: proposed }
}

/* ------------------------------- intents ------------------------------- */

function profitAnswer(snap: Snapshot, lang: AssistantLang, period: Period) {
  const now = new Date(snap.now)
  const range = periodRange(period === "all" ? "today" : period, now)
  const label = PERIOD_LABEL[lang][period === "all" ? "today" : period]
  const { byId, byTitle } = productMaps(snap)
  let earned = 0, pending = 0, inConf = 0, unknown = 0
  let deliveredOrders = 0, deliveredSales = 0, newOrders = 0
  for (const o of snap.orders) {
    const stage = stageOf(o)
    if (inRange(o.created_at, range) && stage !== "cancelled") newOrders++
    const { profit, unknownUnits } = orderProfit(o, byId, byTitle)
    if (stage === "delivered" && inRange(o.stage_updated_at || o.created_at, range)) {
      earned += profit; unknown += unknownUnits
      deliveredOrders++; deliveredSales += Number(o.total || 0)
    } else if (["confirmed", "ready_to_ship", "dispatched"].includes(stage) && inRange(o.created_at, range)) {
      pending += profit
    } else if (["new", "calling"].includes(stage) && inRange(o.created_at, range)) {
      inConf += profit
    }
  }
  const facts = { period, earned, pending, in_confirmation: inConf, delivered_orders: deliveredOrders, delivered_sales: deliveredSales, orders_in_period: newOrders, unknown_profit_units: unknown }
  const unknownNote = unknown
    ? lang === "ar"
      ? `\n⚠️ ${unknown} قطعة توصلات بلا عمولة/كلفة معروفة، ما دخلاش في الربح.`
      : `\n⚠️ ${unknown} pièce(s) livrée(s) sans commission/coût connu, hors calcul.`
    : ""
  const text = lang === "ar"
    ? `💰 الربح ${label}:\n• ربح مؤكد (توصل وتخلص): ${money(earned, lang)} من ${deliveredOrders} طلب (مبيعات ${money(deliveredSales, lang)})\n• كنستناو يتصرف (تأكد/في الطريق): ${money(pending, lang)}\n• مازال في التأكيد: ${money(inConf, lang)}\n• طلبات دخلات ${label}: ${newOrders}${unknownNote}\nالربح كيتحسب غير ملي الطلب كيوصل — اللي في الطريق مازال ما دخلش للجيب.`
    : `💰 Bénéfice ${label} :\n• Gagné (livré et payé) : ${money(earned, lang)} sur ${deliveredOrders} commande(s) (ventes ${money(deliveredSales, lang)})\n• En attente de paiement (confirmé/en route) : ${money(pending, lang)}\n• Encore en confirmation : ${money(inConf, lang)}\n• Commandes reçues ${label} : ${newOrders}${unknownNote}\nLe bénéfice ne compte qu'à la livraison.`
  return answer("profit", lang, text, facts)
}

function salesAnswer(snap: Snapshot, lang: AssistantLang, period: Period) {
  const now = new Date(snap.now)
  const range = periodRange(period === "all" ? "week" : period, now)
  const label = PERIOD_LABEL[lang][period === "all" ? "week" : period]
  const inP = snap.orders.filter((o) => inRange(o.created_at, range))
  const active = inP.filter((o) => stageOf(o) !== "cancelled")
  const sales = active.reduce((a, o) => a + Number(o.total || 0), 0)
  const delivered = inP.filter((o) => stageOf(o) === "delivered")
  const deliveredSales = delivered.reduce((a, o) => a + Number(o.total || 0), 0)
  const aov = active.length ? Math.round(sales / active.length) : 0
  const facts = { period, orders: inP.length, sales, delivered_orders: delivered.length, delivered_sales: deliveredSales, aov }
  const text = lang === "ar"
    ? `🧾 المبيعات ${label}: ${money(sales, lang)} من ${active.length} طلب (متوسط الطلب ${money(aov, lang)}).\nتوصل وتخلص منها: ${money(deliveredSales, lang)} (${delivered.length} طلب). الباقي مازال في التأكيد ولا في الطريق.`
    : `🧾 Ventes ${label} : ${money(sales, lang)} sur ${active.length} commande(s) (panier moyen ${money(aov, lang)}).\nLivré et payé : ${money(deliveredSales, lang)} (${delivered.length} commande(s)). Le reste est en confirmation ou en route.`
  return answer("sales", lang, text, facts)
}

function topProductAnswer(snap: Snapshot, lang: AssistantLang, period: Period) {
  const now = new Date(snap.now)
  const range = periodRange(period, now)
  const label = PERIOD_LABEL[lang][period]
  const agg = new Map<string, { title: string; units: number; delivered: number; revenue: number }>()
  for (const o of snap.orders) {
    if (stageOf(o) === "cancelled" || !inRange(o.created_at, range)) continue
    for (const it of o.items || []) {
      const key = it.product_id || normalizeText(it.title || "")
      const row = agg.get(key) || { title: it.title || "منتج", units: 0, delivered: 0, revenue: 0 }
      const qty = Number(it.quantity || 1)
      row.units += qty
      row.revenue += qty * Number(it.unit_price || 0)
      if (stageOf(o) === "delivered") row.delivered += qty
      agg.set(key, row)
    }
  }
  const top = [...agg.values()].sort((a, b) => b.units - a.units).slice(0, 5)
  if (!top.length)
    return answer("top_product", lang,
      lang === "ar" ? `مازال حتى مبيعة ما تسجلات ${label}.` : `Aucune vente enregistrée ${label}.`,
      { period, top: [] })
  const lines = top.map((r, i) =>
    lang === "ar"
      ? `${i + 1}. ${r.title} — ${r.units} قطعة (توصل ${r.delivered}) · ${money(r.revenue, lang)}`
      : `${i + 1}. ${r.title} — ${r.units} pièce(s) (livrées ${r.delivered}) · ${money(r.revenue, lang)}`)
  const text = (lang === "ar"
    ? `🏆 أكثر المنتجات مبيعاً ${label}:\n`
    : `🏆 Produits les plus vendus ${label} :\n`) + lines.join("\n")
  return answer("top_product", lang, text, { period, top })
}

function lowStockAnswer(snap: Snapshot, lang: AssistantLang) {
  const low = snap.products
    .filter((p) => p.status === "published" && p.stock != null && Number(p.stock) <= 5)
    .sort((a, b) => Number(a.stock) - Number(b.stock))
  const out = low.filter((p) => Number(p.stock) <= 0)
  const facts = { low_stock: low.map((p) => ({ id: p.id, title: p.title, stock: p.stock })), out_of_stock: out.length }
  if (!low.length)
    return answer("low_stock", lang,
      lang === "ar" ? "✅ الستوك مزيان: حتى منتج منشور ما قرب يسالي (كلشي فوق 5)." : "✅ Stock OK : aucun produit publié sous 5 unités.",
      facts)
  const lines = low.slice(0, 10).map((p) =>
    lang === "ar"
      ? `• ${p.title} — بقى ${p.stock}${Number(p.stock) <= 0 ? " (سالا!)" : ""}`
      : `• ${p.title} — reste ${p.stock}${Number(p.stock) <= 0 ? " (rupture !)" : ""}`)
  const text = (lang === "ar"
    ? `📦 ${low.length} منتج قرب يسالي الستوك ديالو${out.length ? `، منهم ${out.length} سالا بالمرة` : ""}:\n`
    : `📦 ${low.length} produit(s) presque en rupture${out.length ? `, dont ${out.length} en rupture totale` : ""} :\n`)
    + lines.join("\n")
    + (low.length > 10 ? (lang === "ar" ? `\n…وزيد ${low.length - 10} آخرين.` : `\n…et ${low.length - 10} autres.`) : "")
    + (lang === "ar"
      ? "\nبغيتي نبدل الستوك؟ قول ليا مثلاً: «بدل ستوك <اسم المنتج> ل 20» وغادي نطلب منك التأكيد قبل ما نبدل."
      : "\nPour ajuster : dites par exemple « mets le stock de <produit> à 20 », je demanderai confirmation avant.")
  return answer("low_stock", lang, text, facts)
}

function ordersStatusAnswer(snap: Snapshot, lang: AssistantLang) {
  const now = new Date(snap.now).getTime()
  const counts: Record<string, number> = {}
  for (const o of snap.orders) counts[stageOf(o)] = (counts[stageOf(o)] || 0) + 1
  const unconfirmed = snap.orders.filter((o) => ["new", "calling"].includes(stageOf(o)))
  const stale = unconfirmed.filter((o) => now - new Date(o.created_at).getTime() > 2 * 3600000)
  const todayRange = periodRange("today", new Date(snap.now))
  const newToday = snap.orders.filter((o) => inRange(o.created_at, todayRange)).length
  const unconfirmedValue = unconfirmed.reduce((a, o) => a + Number(o.total || 0), 0)
  const facts = { stage_counts: counts, unconfirmed: unconfirmed.length, unconfirmed_stale_2h: stale.length, unconfirmed_value: unconfirmedValue, orders_today: newToday }
  const stageLine = ["new", "calling", "confirmed", "ready_to_ship", "dispatched", "delivered", "returned", "cancelled"]
    .filter((s) => counts[s])
    .map((s) => `${stageLabel(s, lang)} ${counts[s]}`)
    .join(" · ")
  const text = lang === "ar"
    ? `📋 الطلبات:\n• جديدة غير مؤكدة: ${unconfirmed.length} طلب بقيمة ${money(unconfirmedValue, lang)}${stale.length ? ` — منهم ${stale.length} فاتو ساعتين بلا تأكيد، عيّط ليهم دابا` : ""}\n• دخلو اليوم: ${newToday}\n• المراحل: ${stageLine || "حتى طلب"}`
    : `📋 Commandes :\n• Non confirmées : ${unconfirmed.length} pour ${money(unconfirmedValue, lang)}${stale.length ? ` — dont ${stale.length} depuis plus de 2h, à appeler maintenant` : ""}\n• Reçues aujourd'hui : ${newToday}\n• Étapes : ${stageLine || "aucune commande"}`
  return answer("orders_status", lang, text, facts)
}

function searchAnswer(snap: Snapshot, lang: AssistantLang, rawQuery: string) {
  const query = rawQuery.trim()
  const digits = query.replace(/\D/g, "")
  // Phone number -> customer history.
  if (digits.length >= 9) {
    const tail = digits.slice(-9)
    const mine = snap.orders.filter((o) => String(o.phone || "").replace(/\D/g, "").endsWith(tail))
    if (!mine.length)
      return answer("search_customer", lang,
        lang === "ar" ? `ما لقيت حتى طلب بهاد الرقم ${query}.` : `Aucune commande pour le numéro ${query}.`,
        { phone: query, orders: 0 })
    const delivered = mine.filter((o) => stageOf(o) === "delivered")
    const spent = delivered.reduce((a, o) => a + Number(o.total || 0), 0)
    const name = mine[0].name || ""
    const lines = mine.slice(0, 5).map((o) =>
      `• #${o.display_id} — ${stageLabel(stageOf(o), lang)} · ${money(o.total, lang)} · ${o.city || ""}`)
    const text = (lang === "ar"
      ? `👤 ${name || "زبون"} (${query}): ${mine.length} طلب، توصل ${delivered.length}، خلّص ${money(spent, lang)}.\nآخر الطلبات:\n`
      : `👤 ${name || "Client"} (${query}) : ${mine.length} commande(s), ${delivered.length} livrée(s), payé ${money(spent, lang)}.\nDernières commandes :\n`)
      + lines.join("\n")
    return answer("search_customer", lang, text,
      { phone: query, orders: mine.length, delivered: delivered.length, spent })
  }
  // Bare number -> order display_id.
  if (/^\d{1,7}$/.test(query)) {
    const o = snap.orders.find((x) => String(x.display_id) === query)
    if (o) {
      const items = (o.items || []).map((i: any) => `${i.title} ×${i.quantity || 1}`).join("، ")
      const text = lang === "ar"
        ? `🧾 الطلب #${o.display_id}: ${stageLabel(stageOf(o), lang)} · ${money(o.total, lang)}\nالزبون: ${o.name || "—"} · ${o.phone || ""} · ${o.city || ""}\nالمنتجات: ${items || "—"}`
        : `🧾 Commande #${o.display_id} : ${stageLabel(stageOf(o), lang)} · ${money(o.total, lang)}\nClient : ${o.name || "—"} · ${o.phone || ""} · ${o.city || ""}\nProduits : ${items || "—"}`
      return answer("search_order", lang, text, { display_id: o.display_id, stage: stageOf(o), total: o.total })
    }
  }
  // Product / customer name search.
  const products = findProducts(snap, query, 5)
  const qn = normalizeText(query)
  const customers = snap.orders.filter((o) => normalizeText(o.name || "").includes(qn) && qn.length > 2)
  if (!products.length && !customers.length)
    return answer("search", lang,
      lang === "ar"
        ? `ما لقيت والو على «${query}». جرّب اسم منتج، رقم هاتف الزبون، ولا رقم الطلب.`
        : `Rien trouvé pour « ${query} ». Essayez un produit, un téléphone ou un n° de commande.`,
      { query, products: 0, customers: 0 })
  const parts: string[] = []
  if (products.length) {
    parts.push((lang === "ar" ? "🛍️ منتجات:\n" : "🛍️ Produits :\n") + products.map((p) =>
      lang === "ar"
        ? `• ${p.title} — ${p.status === "published" ? "منشور" : "مسودة"} · ثمن ${p.price_mad != null ? money(p.price_mad, lang) : "—"} · ستوك ${p.stock ?? "—"}${p.profit_mad != null ? ` · ربح/قطعة ${money(p.profit_mad, lang)}` : ""}`
        : `• ${p.title} — ${p.status === "published" ? "publié" : "brouillon"} · prix ${p.price_mad != null ? money(p.price_mad, lang) : "—"} · stock ${p.stock ?? "—"}${p.profit_mad != null ? ` · gain/pièce ${money(p.profit_mad, lang)}` : ""}`
    ).join("\n"))
  }
  if (customers.length) {
    const byPhone = new Map<string, any>()
    for (const o of customers) {
      const k = o.phone || o.name
      const row = byPhone.get(k) || { name: o.name, phone: o.phone, city: o.city, orders: 0 }
      row.orders++
      byPhone.set(k, row)
    }
    parts.push((lang === "ar" ? "👤 زبناء:\n" : "👤 Clients :\n") + [...byPhone.values()].slice(0, 5).map((c) =>
      `• ${c.name || "—"} · ${c.phone || ""} · ${c.city || ""} · ${c.orders} ${lang === "ar" ? "طلب" : "commande(s)"}`
    ).join("\n"))
  }
  return answer("search", lang, parts.join("\n\n"),
    { query, products: products.map((p) => p.id), customers: customers.length })
}

function cashAnswer(snap: Snapshot, lang: AssistantLang) {
  const c = snap.cash
  const text = lang === "ar"
    ? `💵 الكيس:\n• كاش توصل وتخلص: ${money(c.delivered_cash, lang)}\n• تفرّسا: ${money(c.versed, lang)}\n• باقي خاصو يتفرّسا: ${money(c.balance_due, lang)}\n• فلوس في الطريق (تأكد/تصيفط): ${money(c.in_transit, lang)}`
    : `💵 Caisse :\n• Cash livré et payé : ${money(c.delivered_cash, lang)}\n• Versé : ${money(c.versed, lang)}\n• Reste à verser : ${money(c.balance_due, lang)}\n• En route (confirmé/expédié) : ${money(c.in_transit, lang)}`
  return answer("cash", lang, text, { ...c })
}

function abandonedAnswer(snap: Snapshot, lang: AssistantLang) {
  const carts = snap.abandoned_carts
  const value = carts.reduce((a, c) => a + Number(c.subtotal || 0), 0)
  const withPhone = carts.filter((c) => c.phone).length
  const facts = { abandoned: carts.length, value, with_phone: withPhone }
  if (!carts.length)
    return answer("abandoned", lang,
      lang === "ar" ? "🛒 حتى سلة متروكة ما كاينة دابا." : "🛒 Aucun panier abandonné pour le moment.", facts)
  const lines = carts.slice(0, 5).map((c) =>
    `• ${c.name || (lang === "ar" ? "زائر" : "visiteur")} ${c.phone || ""} — ${c.items_label || ""} · ${money(c.subtotal, lang)}`)
  const text = (lang === "ar"
    ? `🛒 ${carts.length} سلة متروكة بقيمة ${money(value, lang)} (${withPhone} عندهم رقم هاتف).\n`
    : `🛒 ${carts.length} panier(s) abandonné(s) pour ${money(value, lang)} (${withPhone} avec téléphone).\n`)
    + lines.join("\n")
    + (lang === "ar"
      ? "\nمن صفحة التنبيهات تقدر تصيفط واتساب الاسترجاع لكل واحد."
      : "\nDepuis la page Alertes, envoyez le WhatsApp de récupération à chacun.")
  return answer("abandoned", lang, text, facts)
}

function customersAnswer(snap: Snapshot, lang: AssistantLang) {
  const map = new Map<string, any>()
  for (const o of snap.orders) {
    const k = String(o.phone || o.name || o.id)
    const row = map.get(k) || { name: o.name, phone: o.phone, city: o.city, orders: 0, delivered: 0, spent: 0 }
    row.orders++
    if (stageOf(o) === "delivered") { row.delivered++; row.spent += Number(o.total || 0) }
    map.set(k, row)
  }
  const top = [...map.values()].sort((a, b) => b.spent - a.spent || b.orders - a.orders).slice(0, 5)
  if (!top.length)
    return answer("customers", lang,
      lang === "ar" ? "مازال حتى زبون ما طلب." : "Aucun client pour le moment.", { top: [] })
  const lines = top.map((c, i) =>
    lang === "ar"
      ? `${i + 1}. ${c.name || "زبون"} (${c.city || ""}) — ${c.orders} طلب، توصل ${c.delivered}، خلّص ${money(c.spent, lang)}`
      : `${i + 1}. ${c.name || "Client"} (${c.city || ""}) — ${c.orders} commande(s), ${c.delivered} livrée(s), payé ${money(c.spent, lang)}`)
  return answer("customers", lang,
    (lang === "ar" ? "👑 أفضل الزبناء:\n" : "👑 Meilleurs clients :\n") + lines.join("\n"),
    { top })
}

function todayPlanAnswer(snap: Snapshot, lang: AssistantLang) {
  const now = new Date(snap.now).getTime()
  const unconfirmed = snap.orders.filter((o) => ["new", "calling"].includes(stageOf(o)))
  const stale = unconfirmed.filter((o) => now - new Date(o.created_at).getTime() > 2 * 3600000)
  const unconfirmedValue = unconfirmed.reduce((a, o) => a + Number(o.total || 0), 0)
  const low = snap.products.filter((p) => p.status === "published" && p.stock != null && Number(p.stock) <= 5)
  const out = low.filter((p) => Number(p.stock) <= 0)
  const carts = snap.abandoned_carts.filter((c) => c.phone)
  const cartValue = carts.reduce((a, c) => a + Number(c.subtotal || 0), 0)
  const ready = snap.orders.filter((o) => ["confirmed", "ready_to_ship"].includes(stageOf(o)))
  const top = topProductAnswer(snap, lang, "week").facts.top?.[0]
  const steps: string[] = []
  if (stale.length)
    steps.push(lang === "ar"
      ? `عيّط دابا لـ${stale.length} طلب فاتو ساعتين بلا تأكيد (من أصل ${unconfirmed.length} غير مؤكد بقيمة ${money(unconfirmedValue, lang)}). التأكيد السريع هو أكبر ربح.`
      : `Appelez maintenant les ${stale.length} commande(s) non confirmées depuis plus de 2h (sur ${unconfirmed.length}, ${money(unconfirmedValue, lang)}).`)
  else if (unconfirmed.length)
    steps.push(lang === "ar"
      ? `أكّد ${unconfirmed.length} طلب جديد بقيمة ${money(unconfirmedValue, lang)} قبل ما يبردو.`
      : `Confirmez les ${unconfirmed.length} nouvelle(s) commande(s) (${money(unconfirmedValue, lang)}) avant qu'elles refroidissent.`)
  if (ready.length)
    steps.push(lang === "ar"
      ? `صيفط ${ready.length} طلب تأكد وجاهز — كل نهار تأخير كينقص نسبة التوصيل.`
      : `Expédiez les ${ready.length} commande(s) confirmées et prêtes.`)
  if (carts.length)
    steps.push(lang === "ar"
      ? `استرجع ${carts.length} سلة متروكة عندها رقم هاتف (قيمة ${money(cartValue, lang)}) بواتساب من صفحة التنبيهات.`
      : `Récupérez ${carts.length} panier(s) abandonné(s) avec téléphone (${money(cartValue, lang)}) via WhatsApp.`)
  if (out.length)
    steps.push(lang === "ar"
      ? `صلّح الستوك: ${out.length} منتج سالا (${out.slice(0, 3).map((p) => p.title).join("، ")}) — يا تعاود تجيب، يا تخفيه من المتجر.`
      : `Corrigez le stock : ${out.length} produit(s) en rupture (${out.slice(0, 3).map((p) => p.title).join(", ")}).`)
  else if (low.length)
    steps.push(lang === "ar"
      ? `راقب الستوك: ${low.length} منتج قرب يسالي.`
      : `Surveillez le stock : ${low.length} produit(s) presque en rupture.`)
  if (snap.cash.balance_due > 0)
    steps.push(lang === "ar"
      ? `فرّسا الكاش: باقي ${money(snap.cash.balance_due, lang)} ما تفرّساش من الكاش اللي توصل.`
      : `Versez le cash : il reste ${money(snap.cash.balance_due, lang)} non versés.`)
  if (top)
    steps.push(lang === "ar"
      ? `دفع بالمنتج الرابح: «${top.title}» تباع ${top.units} قطعة هاد السيمانة — زيدو في الإعلانات والصفحة الرئيسية.`
      : `Poussez le produit gagnant : « ${top.title} » (${top.units} pièces cette semaine).`)
  if (!steps.length)
    steps.push(lang === "ar"
      ? "كلشي مسيّر مزيان اليوم: حتى طلب ما كيستنى، الستوك مزيان، والكيس مسوّى. ركّز على جلب طلبات جداد (إعلان ولا محتوى)."
      : "Tout est sous contrôle aujourd'hui : rien en attente, stock OK, caisse réglée. Concentrez-vous sur de nouvelles commandes.")
  const text = (lang === "ar" ? "🗓️ خطة اليوم، بالترتيب:\n" : "🗓️ Plan du jour, par priorité :\n")
    + steps.map((s, i) => `${i + 1}. ${s}`).join("\n")
  return answer("today_plan", lang, text, {
    unconfirmed: unconfirmed.length, stale: stale.length, ready: ready.length,
    abandoned_with_phone: carts.length, low_stock: low.length, out_of_stock: out.length,
    balance_due: snap.cash.balance_due,
  })
}

function helpAnswer(lang: AssistantLang) {
  const text = lang === "ar"
    ? "سلام! أنا مساعد لمسة 🤖 مربوط مباشرة بقاعدة البيانات ديال المتجر. سولني بالدارجة ولا بالفرنسية، مثلاً:\n"
      + SUGGESTIONS.ar.map((s) => `• ${s}`).join("\n")
      + "\nوتقدر تطلب تبديلات: «بدل ستوك <منتج> ل 20»، «بدل ثمن <منتج> ل 249»، «زيد منتج مسودة سميتو <الاسم> بثمن 199» — ما كنبدل حتى حاجة حتى تأكد بزر التأكيد."
    : "Bonjour ! Je suis l'assistant LAMSA 🤖 connecté en direct à la base du magasin. Demandez en darija ou en français, par exemple :\n"
      + SUGGESTIONS.fr.map((s) => `• ${s}`).join("\n")
      + "\nModifications possibles : « mets le stock de <produit> à 20 », « change le prix de <produit> à 249 », « crée un produit brouillon <nom> à 199 » — rien ne change sans votre confirmation."
  return answer("help", lang, text, { suggestions: SUGGESTIONS[lang] })
}

/* --------------------------- write proposals --------------------------- */

const WRITE_VERB = /(بدل|بدلي|غير|حط|رجع|نقص|زود|زيد|change|modifie|mets|met|fixe|ajuste)/
const lastNumber = (s: string) => {
  const nums = s.match(/\d+(?:[.,]\d+)?/g)
  return nums?.length ? Number(nums[nums.length - 1].replace(",", ".")) : null
}

function stripWriteWords(raw: string): string {
  return normalizeText(raw)
    .replace(/\b(بدل|بدلي|غير|حط|رجع|نقص|زود|ستوك|المخزون|stock|ثمن|الثمن|سعر|السعر|prix|ديال|de|du|des|le|la|les|a|à|ل|الى|الي|في|ب|بثمن)\b/g, " ")
    .replace(/\d+(?:[.,]\d+)?/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function proposeVariantChange(
  snap: Snapshot, lang: AssistantLang, kind: "set_stock" | "set_price", raw: string, value: number
) {
  const query = stripWriteWords(raw)
  const matches = findProducts(snap, query, 3)
  if (!matches.length)
    return answer(kind, lang,
      lang === "ar"
        ? `ما لقيت حتى منتج كيشبه «${query || raw}». عطيني الاسم كيفما هو في المتجر.`
        : `Aucun produit ne ressemble à « ${query || raw} ». Donnez le nom exact du magasin.`,
      { query })
  const product = matches[0]
  const variants = (product.variants || []).filter((v: any) =>
    kind === "set_price" ? true : v.manage_inventory !== false)
  if (!variants.length)
    return answer(kind, lang,
      lang === "ar"
        ? `«${product.title}» ما عندوش ستوك مدار (أفيلييت) — الستوك عند المنصة، ما نقدرش نبدلو من هنا.`
        : `« ${product.title} » n'a pas de stock géré ici (affiliation) — le stock est chez la plateforme.`,
      { product_id: product.id })
  const actions: ProposedAction[] = variants.slice(0, 6).map((v: any) => {
    const variantLabel = variants.length > 1 ? ` (${v.title})` : ""
    return kind === "set_stock"
      ? {
          type: "set_stock",
          label_ar: `بدل ستوك «${product.title}»${variantLabel} من ${v.stock ?? "—"} ل ${value}`,
          label_fr: `Stock de « ${product.title} »${variantLabel} : ${v.stock ?? "—"} → ${value}`,
          payload: { variant_id: v.id, product_id: product.id, quantity: value, previous: v.stock ?? null },
        }
      : {
          type: "set_price",
          label_ar: `بدل ثمن «${product.title}»${variantLabel} من ${v.price_mad != null ? money(v.price_mad, "ar") : "—"} ل ${money(value, "ar")}`,
          label_fr: `Prix de « ${product.title} »${variantLabel} : ${v.price_mad != null ? money(v.price_mad, "fr") : "—"} → ${money(value, "fr")}`,
          payload: { variant_id: v.id, product_id: product.id, amount: value, previous: v.price_mad ?? null },
        }
  })
  const text = lang === "ar"
    ? variants.length > 1
      ? `لقيت «${product.title}» وعندو ${variants.length} مقاسات/ألوان. ختار شنو نبدل وأكّد — ما غادي يتبدل والو قبل التأكيد:`
      : `وجدت التبديل. أكّد بالزر باش يتنفذ — ما غادي يتبدل والو قبل التأكيد:`
    : variants.length > 1
      ? `« ${product.title} » a ${variants.length} variantes. Choisissez et confirmez — rien ne change avant confirmation :`
      : `Modification prête. Confirmez avec le bouton — rien ne change avant confirmation :`
  return answer(kind, lang, text, { product_id: product.id, value }, actions)
}

function proposeDraftProduct(lang: AssistantLang, raw: string) {
  const priceMatch = raw.match(/(?:بثمن|ثمن|prix|à|a)\s*(\d+(?:[.,]\d+)?)/i)
  const price = priceMatch ? Number(priceMatch[1].replace(",", ".")) : lastNumber(raw)
  let title = ""
  const named = raw.match(/(?:سميتو|اسمو|اسمه|سميه|nommé|nomme|appelé|appele)\s+(.+?)(?:\s+بثمن|\s+ثمن|\s+prix|\s+à\s+\d|\s*$)/i)
  if (named) title = named[1].trim()
  if (!title) {
    const after = raw.match(/(?:منتج|produit)\s+(?:مسودة|brouillon)?\s*(.+?)(?:\s+بثمن|\s+ثمن|\s+prix|\s+à\s+\d|\s*$)/i)
    if (after) title = after[1].replace(/^(مسودة|brouillon)\s+/i, "").trim()
  }
  title = title.replace(/\d+(?:[.,]\d+)?\s*(د\.م\.|dh|درهم)?$/i, "").trim().slice(0, 120)
  if (!title || !price || price <= 0)
    return answer("create_draft_product", lang,
      lang === "ar"
        ? "باش نصاوب منتج مسودة خاصني الاسم والثمن، مثلاً: «زيد منتج مسودة سميتو قميص صيفي بثمن 199»."
        : "Pour créer un brouillon il me faut le nom et le prix, par exemple : « crée un produit brouillon chemise été à 199 ».",
      {})
  const action: ProposedAction = {
    type: "create_draft_product",
    label_ar: `صاوب منتج مسودة «${title}» بثمن ${money(price, "ar")} (ما غاديش يتنشر)`,
    label_fr: `Créer le brouillon « ${title} » à ${money(price, "fr")} (non publié)`,
    payload: { title, price_mad: Math.round(price) },
  }
  const text = lang === "ar"
    ? "وجدت المنتج المسودة. أكّد بالزر باش يتخلق — غادي يبقى مسودة حتى تنشرو بنفسك:"
    : "Brouillon prêt. Confirmez avec le bouton — il restera en brouillon jusqu'à publication manuelle :"
  return answer("create_draft_product", lang, text, { title, price_mad: Math.round(price) }, [action])
}

/* ------------------------------ dispatcher ------------------------------ */

export function askAssistant(snap: Snapshot, message: string, uiLang = "ar"): AssistantAnswer {
  const raw = String(message || "").slice(0, 500).trim()
  const lang = detectLang(raw, uiLang)
  const n = normalizeText(raw)
  if (!raw) return helpAnswer(lang)
  const period = detectPeriod(n)
  const value = lastNumber(raw)

  // Write proposals first (they need a verb + a number, so read questions
  // like «شحال ثمن X» never mutate anything).
  if (/(زيد|خلق|صاوب|انشي|اضف|cree|creer|ajoute|ajouter)/.test(n) && /(منتج|produit)/.test(n))
    return proposeDraftProduct(lang, raw)
  if (WRITE_VERB.test(n) && value != null && /(ستوك|المخزون|stock)/.test(n))
    return proposeVariantChange(snap, lang, "set_stock", raw, Math.max(0, Math.round(value)))
  if (WRITE_VERB.test(n) && value != null && value > 0 && /(ثمن|سعر|prix)/.test(n))
    return proposeVariantChange(snap, lang, "set_price", raw, Math.round(value))

  if (/(سلام|مرحبا|اهلا|bonjour|salut|شنو تقدر|شنو كتدير|aide|help|مساعده)/.test(n) && n.length < 60)
    return helpAnswer(lang)
  if (/(اقترح|شنو ندير|شنو خاصني|خطة|plan|propose|que faire|quoi faire|priorite|اولويه)/.test(n))
    return todayPlanAnswer(snap, lang)
  if (/(ربح|ارباح|benefice|gagne|gain|profit)/.test(n))
    return profitAnswer(snap, lang, period)
  if (/(اكثر منتج|اكتر منتج|كيتباع|الاكثر مبيعا|plus vendu|meilleur produit|top produit|best)/.test(n))
    return topProductAnswer(snap, lang, period)
  if (/(ستوك|المخزون|stock|rupture|يسالي|قرب يسالي)/.test(n))
    return lowStockAnswer(snap, lang)
  if (/(طلبات جديده|غير موكده|ما تاكد|ماتاكد|non confirmees|nouvelles commandes|شحال طلب|طلبات اليوم|commandes)/.test(n))
    return ordersStatusAnswer(snap, lang)
  if (/(كيس|فيرسومون|caisse|verse|versement)/.test(n))
    return cashAnswer(snap, lang)
  if (/(سلال|سله متروكه|panier)/.test(n))
    return abandonedAnswer(snap, lang)
  if (/(افضل زبون|احسن زبون|meilleur client|top client|الزبناء)/.test(n))
    return customersAnswer(snap, lang)
  if (/(مبيعات|بعنا|ventes|vendu|chiffre)/.test(n))
    return salesAnswer(snap, lang, period)
  if (/(ارجاع|retour)/.test(n)) {
    const total = snap.orders.length || 1
    const returned = snap.orders.filter((o) => stageOf(o) === "returned").length
    const cancelled = snap.orders.filter((o) => stageOf(o) === "cancelled").length
    const rate = Math.round((returned / total) * 100)
    const text = lang === "ar"
      ? `↩️ الإرجاع: ${returned} طلب رجع من ${snap.orders.length} (${rate}%). الإلغاء: ${cancelled}.`
      : `↩️ Retours : ${returned} sur ${snap.orders.length} commandes (${rate}%). Annulations : ${cancelled}.`
    return answer("returns", lang, text, { returned, cancelled, total: snap.orders.length, rate })
  }
  // Search: explicit verb, phone, order number, or a product/customer name.
  const searchMatch = raw.match(/^(?:قلب على|قلّب على|ابحث عن|ابحث|دور على|cherche|recherche|trouve)\s+(.+)$/i)
  if (searchMatch) return searchAnswer(snap, lang, searchMatch[1])
  const digits = raw.replace(/\D/g, "")
  if (digits.length >= 9 && digits.length >= raw.replace(/\s/g, "").length - 2)
    return searchAnswer(snap, lang, raw)
  if (/^\d{1,7}$/.test(raw)) return searchAnswer(snap, lang, raw)
  if (/(ثمن|سعر|prix)/.test(n)) {
    const q = stripWriteWords(raw)
    if (q) return searchAnswer(snap, lang, q)
  }
  const maybeProduct = findProducts(snap, raw, 1)
  if (maybeProduct.length && normalizeText(maybeProduct[0].title).length > 3)
    return searchAnswer(snap, lang, raw)

  return answer("unknown", lang,
    (lang === "ar"
      ? "ما فهمتش السؤال مزيان. أنا كنعرف نجاوب على الربح، المبيعات، الستوك، الطلبات، الزبناء والكيس من قاعدة البيانات مباشرة. جرّب مثلاً:\n"
      : "Je n'ai pas bien compris. Je réponds sur les bénéfices, ventes, stock, commandes, clients et caisse, en direct de la base. Essayez par exemple :\n")
      + SUGGESTIONS[lang].slice(0, 4).map((s) => `• ${s}`).join("\n"),
    { suggestions: SUGGESTIONS[lang] })
}
