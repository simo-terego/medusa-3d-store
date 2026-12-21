/**
 * LAMSA growth helpers (pure, unit-testable — no Medusa imports):
 * 1) Smart confirmation queue scoring from real order signals.
 * 2) WhatsApp template rendering per COD stage.
 * 3) Abandoned-cart recovery promo config + message.
 * Nothing here sends anything externally; admins click wa.me links.
 */

export type Reason = {
  code: string
  delta: number
  ar: string
  fr: string
  en: string
}

export type ConfirmationInput = {
  stage?: string
  created_at?: string | Date
  call_attempts?: number
  call_outcome?: string
  next_callback?: string | null
  phone?: string
  phone_risk?: string
  total?: number
  city?: string
  address?: string
  quartier?: string
  /** Units across line items. */
  item_units?: number
  /** History of this phone across all orders (including this one). */
  phone_history?: {
    orders?: number
    delivered?: number
    cancelled?: number
    returned?: number
    blacklisted?: boolean
  }
  /** This city's history across all orders. */
  city_history?: { orders?: number; confirmed_or_delivered?: number }
}

const reason = (
  code: string,
  delta: number,
  ar: string,
  fr: string,
  en: string
): Reason => ({ code, delta, ar, fr, en })

/**
 * Confirmation probability 0-100. Transparent additive model over real
 * signals only (age, attempts, phone risk, amount, city history, repeat
 * customer, items, address completeness, callback state) — every point
 * is explained by a reason chip so staff can sanity-check the ranking.
 */
export function scoreConfirmation(
  o: ConfirmationInput,
  now: number = Date.now()
): { score: number; band: "high" | "medium" | "low"; age_hours: number; reasons: Reason[] } {
  const reasons: Reason[] = []
  let score = 50
  const add = (r: Reason) => {
    score += r.delta
    if (r.delta !== 0) reasons.push(r)
  }

  const created = o.created_at ? new Date(o.created_at).getTime() : now
  const ageHours = Math.max(0, (now - created) / 3600000)
  if (ageHours <= 1)
    add(reason("fresh", 14, "طلب جديد — الزبون مازال سخون", "Commande fraîche", "Fresh order"))
  else if (ageHours <= 4)
    add(reason("recent", 10, "طلب حديث (أقل من 4 ساعات)", "Récente (< 4 h)", "Recent (< 4h)"))
  else if (ageHours <= 12)
    add(reason("same_day", 4, "طلب اليوم", "Commande du jour", "Same-day order"))
  else if (ageHours <= 24)
    add(reason("age_1d", -4, "فات عليه نهار بلا تأكيد", "Plus d'un jour sans confirmation", "Over a day unconfirmed"))
  else if (ageHours <= 48)
    add(reason("age_2d", -12, "يومين بلا تأكيد — كيبرد", "2 jours sans confirmation", "2 days unconfirmed"))
  else
    add(reason("age_old", -20, "قديم بلا تأكيد — احتمال ضعيف", "Ancienne, peu probable", "Old, unlikely"))

  const attempts = Number(o.call_attempts || 0)
  if (attempts === 0)
    add(reason("no_attempt", 6, "مازال ما تعيّطش ليه", "Pas encore appelé", "Not called yet"))
  else if (attempts === 2)
    add(reason("attempts_2", -8, "جوج محاولات بلا جواب", "2 tentatives sans réponse", "2 attempts, no answer"))
  else if (attempts === 3)
    add(reason("attempts_3", -16, "3 محاولات بلا جواب", "3 tentatives sans réponse", "3 attempts, no answer"))
  else if (attempts >= 4)
    add(reason("attempts_many", -24, `${attempts} محاولات بلا جواب`, `${attempts} tentatives sans réponse`, `${attempts} attempts, no answer`))

  const outcome = String(o.call_outcome || "")
  if (outcome === "callback")
    add(reason("callback_asked", 4, "طلب يعاود يعيّط", "A demandé un rappel", "Asked for a callback"))
  else if (outcome === "no_answer" || outcome === "busy")
    add(reason("no_answer", -6, "آخر مكالمة: ما جاوبش/مشغول", "Dernier appel sans réponse", "Last call unanswered"))
  else if (outcome === "wrong_number")
    add(reason("wrong_number", -30, "الرقم غلط", "Mauvais numéro", "Wrong number"))
  else if (outcome === "refused")
    add(reason("refused", -40, "رفض في المكالمة", "A refusé au téléphone", "Refused on the call"))

  if (o.next_callback) {
    const due = new Date(o.next_callback).getTime()
    if (Number.isFinite(due) && due <= now)
      add(reason("callback_due", 6, "وقت المكالمة الموعودة وصل", "Rappel promis arrivé", "Promised callback is due"))
  }

  const phone = String(o.phone || "").replace(/\D/g, "")
  if (!phone)
    add(reason("no_phone", -35, "ما كاين حتى رقم هاتف", "Aucun numéro", "No phone number"))
  else if (o.phone_risk === "invalid")
    add(reason("phone_invalid", -35, "رقم هاتف غير صالح", "Numéro invalide", "Invalid phone"))
  else if (o.phone_risk === "suspicious")
    add(reason("phone_suspicious", -18, "رقم مشبوه (أرقام مكررة)", "Numéro suspect", "Suspicious phone"))
  else
    add(reason("phone_ok", 8, "رقم هاتف صحيح", "Numéro valide", "Valid phone"))

  const total = Number(o.total || 0)
  if (total > 0 && total <= 250)
    add(reason("amount_small", 8, "مبلغ صغير — ساهل يتأكد", "Petit montant", "Small amount"))
  else if (total > 250 && total <= 400)
    add(reason("amount_mid", 4, "مبلغ متوسط", "Montant moyen", "Mid amount"))
  else if (total > 600 && total <= 900)
    add(reason("amount_high", -6, "مبلغ كبير شوية", "Montant élevé", "High amount"))
  else if (total > 900)
    add(reason("amount_very_high", -12, "مبلغ كبير — تردد أكثر", "Très gros montant", "Very high amount"))
  else if (!total)
    add(reason("amount_unknown", -4, "المبلغ ما معروفش", "Montant inconnu", "Unknown amount"))

  const city = o.city_history || {}
  const cityOrders = Number(city.orders || 0)
  if (cityOrders >= 3) {
    const rate = Number(city.confirmed_or_delivered || 0) / cityOrders
    const pct = Math.round(rate * 100)
    if (rate >= 0.7)
      add(reason("city_good", 10, `${o.city || "المدينة"}: ${pct}% تأكيد تاريخياً`, `${o.city}: ${pct}% de confirmation`, `${o.city}: ${pct}% historically confirmed`))
    else if (rate >= 0.5)
      add(reason("city_ok", 5, `${o.city || "المدينة"}: ${pct}% تأكيد تاريخياً`, `${o.city}: ${pct}% de confirmation`, `${o.city}: ${pct}% historically confirmed`))
    else if (rate < 0.3)
      add(reason("city_weak", -8, `${o.city || "المدينة"}: غير ${pct}% تأكيد تاريخياً`, `${o.city}: seulement ${pct}%`, `${o.city}: only ${pct}% confirmed`))
  }

  const h = o.phone_history || {}
  if (h.blacklisted)
    add(reason("blacklisted", -60, "الرقم محظور", "Numéro bloqué", "Blacklisted phone"))
  const delivered = Number(h.delivered || 0)
  if (delivered >= 2)
    add(reason("repeat_delivered", 18, `زبون وفي: ${delivered} طلبات توصلو`, `Client fidèle: ${delivered} livraisons`, `Loyal: ${delivered} delivered`))
  else if (delivered === 1)
    add(reason("repeat_delivered", 14, "سبق ليه توصل بطلب", "Déjà livré une fois", "Delivered before"))
  const bad = Number(h.cancelled || 0) + Number(h.returned || 0)
  if (bad > 0 && delivered === 0)
    add(reason("bad_history", -Math.min(24, bad * 12), `${bad} إلغاء/إرجاع قبل`, `${bad} annulation(s)/retour(s) avant`, `${bad} past cancel/return`))
  else if (Number(h.orders || 0) > 1 && delivered === 0 && bad === 0)
    add(reason("repeat_order", 4, "طلب مكرر من نفس الرقم", "Commande répétée", "Repeat order"))

  const units = Number(o.item_units || 0)
  if (units >= 2 && units <= 3)
    add(reason("items_multi", 6, `${units} قطع — نية شراء قوية`, `${units} articles`, `${units} items`))
  else if (units === 1)
    add(reason("items_one", 2, "قطعة وحدة", "Un article", "Single item"))
  else if (units >= 4)
    add(reason("items_bulk", -4, `${units} قطع — طلب كبير يتراجع عليه`, `${units} articles (gros panier)`, `${units} items (bulk)`))

  if (o.address && o.quartier)
    add(reason("address_full", 4, "العنوان كامل", "Adresse complète", "Full address"))
  else if (!o.address)
    add(reason("address_missing", -8, "العنوان ناقص", "Adresse manquante", "Missing address"))

  const clamped = Math.max(0, Math.min(100, Math.round(score)))
  return {
    score: clamped,
    band: clamped >= 70 ? "high" : clamped >= 45 ? "medium" : "low",
    age_hours: Math.round(ageHours * 10) / 10,
    reasons: reasons
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 5),
  }
}

/** Rank unconfirmed orders: highest confirmation probability first. */
export function rankConfirmationQueue<T extends ConfirmationInput>(
  orders: T[],
  now: number = Date.now()
) {
  return orders
    .filter((o) => ["new", "calling"].includes(String(o.stage || "new")))
    .map((o) => {
      const s = scoreConfirmation(o, now)
      return {
        ...o,
        confirm_score: s.score,
        confirm_band: s.band,
        age_hours: s.age_hours,
        confirm_reasons: s.reasons,
        expected_value_mad: Math.round((s.score / 100) * Number(o.total || 0)),
      }
    })
    .sort(
      (a, b) =>
        b.confirm_score - a.confirm_score || b.age_hours - a.age_hours
    )
    .map((o, i) => ({ ...o, confirm_rank: i + 1 }))
}

/** COD stage -> WhatsApp template key (editable in ops templates). */
export const STAGE_TEMPLATE: Record<string, string> = {
  new: "confirm",
  calling: "callback",
  confirmed: "confirmed",
  ready_to_ship: "ready",
  dispatched: "shipped",
  delivered: "delivered",
  returned: "returned",
  cancelled: "cancelled",
}

export const TEMPLATE_KEYS = [
  "confirm",
  "callback",
  "confirmed",
  "ready",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
  "recovery",
] as const

/** Fill {name} {id} {total} {city} {items} {phone} {code} {link} {discount}. */
export function renderTemplate(
  tpl: string,
  vars: Record<string, string | number | undefined | null>
): string {
  return String(tpl || "").replace(/\{(\w+)\}/g, (m, k) =>
    vars[k] == null ? m : String(vars[k])
  )
}

export type RecoveryConfig = {
  code: string
  type: "fixed" | "percentage"
  value: number
  enabled: boolean
}

export const DEFAULT_RECOVERY: RecoveryConfig = {
  code: "LAMSA20",
  type: "fixed",
  value: 20,
  enabled: true,
}

/** Validate admin-entered recovery promo config; never trust raw input. */
export function sanitizeRecoveryConfig(raw: any): RecoveryConfig {
  const code = String(raw?.code || DEFAULT_RECOVERY.code)
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 32)
  const type = raw?.type === "percentage" ? "percentage" : "fixed"
  const value = Math.round(Number(raw?.value))
  return {
    code: code || DEFAULT_RECOVERY.code,
    type,
    value:
      type === "percentage"
        ? Math.min(50, Math.max(1, Number.isFinite(value) ? value : 5))
        : Math.min(200, Math.max(1, Number.isFinite(value) ? value : 20)),
    enabled: raw?.enabled !== false,
  }
}

export const recoveryDiscountLabel = (
  cfg: RecoveryConfig,
  lang: "ar" | "fr" | "en" = "ar"
) =>
  cfg.type === "percentage"
    ? `${cfg.value}%`
    : `${cfg.value} ${lang === "ar" ? "د.م." : lang === "fr" ? "DH" : "MAD"}`

/** Storefront resume path; promo is applied by the resume route. */
export const recoveryResumePath = (cartId: string, code: string) =>
  `/ma/cart/resume/${encodeURIComponent(cartId)}?promo=${encodeURIComponent(code)}`
