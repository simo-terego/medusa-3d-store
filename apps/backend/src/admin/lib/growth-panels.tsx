import { Badge, Button, Container, Heading, Input, Text } from "@medusajs/ui"
import { useState } from "react"

/**
 * LAMSA growth panels (Task B):
 * - SmartConfirmationQueue: unconfirmed orders ranked by confirmation
 *   probability (server-scored in lib/cod-growth) with reason chips and
 *   ready WhatsApp/call actions.
 * - AbandonedRecoveryQueue: real abandoned carts with promo + resume
 *   link WhatsApp message, contacted/recovered marks. Nothing auto-sent.
 */

type Lang = "ar" | "fr" | "en"

const T: Record<Lang, any> = {
  ar: {
    smartTitle: "قائمة التأكيد الذكية — مرتبة باحتمال التأكيد",
    smartNote: "اللي في الأول هو الأقرب يتأكد: عمر الطلب، المحاولات، خطر الهاتف، المبلغ، تاريخ المدينة والزبون والقطع. عيّط من الفوق لتحت.",
    score: "احتمال التأكيد", high: "عالي", medium: "متوسط", low: "ضعيف",
    age: "العمر", hours: "ساعة", attempts: "محاولات", call: "اتصال", whatsapp: "واتساب",
    details: "التفاصيل", called: "عيّطت", expected: "قيمة متوقعة", customer: "زبون",
    smartNone: "كلشي تأكد 🎉", showAll: "شوف الكل", showLess: "نقّص",
    recTitle: "استرجاع السلال المتروكة — واتساب",
    recNote: "سلال حقيقية فيها منتجات وما تكملاتش. الرسالة جاهزة بالكود ورابط إكمال السلة — ما كيتصيفط حتى حاجة بوحدها، أنت اللي كتكليكي.",
    pending: "كنستنى التواصل", contacted: "تم التواصل", recovered: "تسترجعات", all: "الكل",
    pendingValue: "قيمة السلال المنتظرة", withPhone: "برقم هاتف",
    markContacted: "علّم تم التواصل", markRecovered: "علّم تسترجعات", markPending: "رجّع للانتظار",
    resume: "رابط إكمال السلة", copy: "انسخ", copied: "تنسخ ✓", noPhone: "ما كاين رقم — ما يمكنش واتساب",
    visitor: "زائر", product: "منتج", subtotal: "المجموع",
    cfgTitle: "كود التخفيض ديال الاسترجاع", code: "الكود", fixed: "مبلغ ثابت (د.م.)",
    percentage: "نسبة %", value: "القيمة", enabled: "مفعّل", saveEnsure: "حفظ + تأكد الكود موجود",
    cfgNote: "إلا بدّلتي القيمة والكود موجود من قبل، غادي يبان ليك تحذير: بدّلها في Promotions ولا ختار كود جديد.",
    noStorefront: "رابط المتجر ما مضبوطش في الخادم (STOREFRONT_URL) — كنستعمل نفس العنوان بمنفذ 8000. ضبطو قبل النشر.",
    recNone: "حتى سلة متروكة ما كاينة بهاد الفلتر.",
  },
  fr: {
    smartTitle: "File de confirmation intelligente — par probabilité",
    smartNote: "En haut = le plus susceptible de confirmer : âge, tentatives, risque tél., montant, historique ville/client, articles. Appelez de haut en bas.",
    score: "Probabilité", high: "Élevée", medium: "Moyenne", low: "Faible",
    age: "Âge", hours: "h", attempts: "tentatives", call: "Appeler", whatsapp: "WhatsApp",
    details: "Détails", called: "Appelé", expected: "Valeur attendue", customer: "Client",
    smartNone: "Tout est confirmé 🎉", showAll: "Tout voir", showLess: "Réduire",
    recTitle: "Récupération des paniers abandonnés — WhatsApp",
    recNote: "Vrais paniers avec articles, non terminés. Message prêt avec code promo et lien de reprise — rien n'est envoyé automatiquement.",
    pending: "À contacter", contacted: "Contacté", recovered: "Récupéré", all: "Tout",
    pendingValue: "Valeur en attente", withPhone: "avec téléphone",
    markContacted: "Marquer contacté", markRecovered: "Marquer récupéré", markPending: "Remettre en attente",
    resume: "Lien de reprise", copy: "Copier", copied: "Copié ✓", noPhone: "Pas de numéro — WhatsApp impossible",
    visitor: "Visiteur", product: "produit(s)", subtotal: "Sous-total",
    cfgTitle: "Code promo de récupération", code: "Code", fixed: "Montant fixe (DH)",
    percentage: "Pourcentage %", value: "Valeur", enabled: "Actif", saveEnsure: "Enregistrer + vérifier le code",
    cfgNote: "Si le code existe déjà avec une autre valeur, un avertissement s'affiche : modifiez dans Promotions ou choisissez un nouveau code.",
    noStorefront: "STOREFRONT_URL non réglé côté serveur — même hôte, port 8000. À régler avant publication.",
    recNone: "Aucun panier abandonné avec ce filtre.",
  },
  en: {
    smartTitle: "Smart confirmation queue — by probability",
    smartNote: "Top = most likely to confirm: order age, attempts, phone risk, amount, city/customer history, items. Call top to bottom.",
    score: "Confirm probability", high: "High", medium: "Medium", low: "Low",
    age: "Age", hours: "h", attempts: "attempts", call: "Call", whatsapp: "WhatsApp",
    details: "Details", called: "Called", expected: "Expected value", customer: "Customer",
    smartNone: "All confirmed 🎉", showAll: "Show all", showLess: "Show less",
    recTitle: "Abandoned cart recovery — WhatsApp",
    recNote: "Real carts with items, not completed. Message ready with promo code + resume link — nothing is sent automatically.",
    pending: "To contact", contacted: "Contacted", recovered: "Recovered", all: "All",
    pendingValue: "Pending cart value", withPhone: "with phone",
    markContacted: "Mark contacted", markRecovered: "Mark recovered", markPending: "Back to pending",
    resume: "Resume cart link", copy: "Copy", copied: "Copied ✓", noPhone: "No phone — WhatsApp impossible",
    visitor: "Visitor", product: "item(s)", subtotal: "Subtotal",
    cfgTitle: "Recovery discount code", code: "Code", fixed: "Fixed amount (MAD)",
    percentage: "Percentage %", value: "Value", enabled: "Enabled", saveEnsure: "Save + ensure code exists",
    cfgNote: "If the code already exists with a different value you get a warning: edit it in Promotions or pick a new code.",
    noStorefront: "STOREFRONT_URL not set on the server — using same host, port 8000. Set it before publishing.",
    recNone: "No abandoned carts with this filter.",
  },
}

const card: React.CSSProperties = {
  border: "1px solid rgba(128,128,128,.25)",
  borderRadius: 14,
  padding: 12,
  background: "rgba(128,128,128,.06)",
}
const wa = (phone: string, text?: string) =>
  `https://wa.me/212${String(phone).replace(/\D/g, "").replace(/^212/, "").replace(/^0/, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`
const BAND_COLOR: Record<string, string> = { high: "#22c55e", medium: "#facc15", low: "#f87171" }

export const SmartConfirmationQueue = ({
  data, lang, money, busy, update, setDetailId, limit = 10,
}: {
  data: any
  lang: Lang
  money: (n: any) => string
  busy: string
  update: (id: string, patch: any) => void
  setDetailId: (id: string) => void
  limit?: number
}) => {
  const t = T[lang]
  const [expanded, setExpanded] = useState(false)
  const queue: any[] = data.confirmation_queue || data.reminders || []
  const shown = expanded ? queue : queue.slice(0, limit)
  return (
    <Container>
      <Heading level="h2">{t.smartTitle} ({queue.length})</Heading>
      <Text size="small">{t.smartNote}</Text>
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        {shown.map((o: any) => (
          <div key={o.id} style={{ ...card, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", borderInlineStart: `5px solid ${BAND_COLOR[o.confirm_band] || "#888"}` }}>
            <div style={{ textAlign: "center", minWidth: 64 }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: BAND_COLOR[o.confirm_band] || "inherit" }}>
                {o.confirm_score ?? "—"}%
              </div>
              <Text size="small">#{o.confirm_rank} · {t[o.confirm_band] || ""}</Text>
              <div style={{ height: 6, borderRadius: 99, background: "rgba(128,128,128,.25)", overflow: "hidden", marginTop: 4 }}>
                <div style={{ height: "100%", width: `${o.confirm_score || 0}%`, background: BAND_COLOR[o.confirm_band] || "#888" }} />
              </div>
            </div>
            <div style={{ flex: "1 1 280px", minWidth: "min(260px,100%)" }}>
              <strong>#{o.display_id} · {o.name || t.customer}</strong>
              <Text size="small">
                {o.city} · {o.phone} · {money(o.total)} · {t.age}: {o.age_hours} {t.hours} · {o.call_attempts} {t.attempts}
                {o.expected_value_mad != null ? ` · ${t.expected}: ${money(o.expected_value_mad)}` : ""}
                {o.attribution?.utm_source ? ` · ${o.attribution.utm_source}${o.attribution.utm_campaign ? `/${o.attribution.utm_campaign}` : ""}` : ""}
                {o.attribution?.lp_handle ? ` · LP: ${o.attribution.lp_handle}` : ""}
              </Text>
              {!!o.items?.length && <Text size="small">{o.items.join("، ")}</Text>}
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
                {(o.confirm_reasons || []).map((r: any) => (
                  <span key={r.code} style={{
                    fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "2px 8px",
                    border: `1px solid ${r.delta >= 0 ? "#22c55e" : "#f87171"}`,
                    color: r.delta >= 0 ? "#22c55e" : "#f87171",
                  }}>
                    {r.delta >= 0 ? "+" : ""}{r.delta} {r[lang] || r.ar}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {!!o.phone && <a href={`tel:${o.phone}`}><Button size="small" variant="secondary">{t.call}</Button></a>}
              {!!o.phone && (
                <a href={wa(o.phone, o.wa_message)} target="_blank" rel="noreferrer">
                  <Button size="small" style={{ background: "#22c55e", color: "#fff" }}>{t.whatsapp}</Button>
                </a>
              )}
              <Button size="small" variant="secondary" disabled={busy === o.id}
                onClick={() => update(o.id, { call_attempts: o.call_attempts + 1, stage: o.stage === "new" ? "calling" : o.stage })}>
                {t.called} ({o.call_attempts})
              </Button>
              <Button size="small" onClick={() => setDetailId(o.id)}>{t.details}</Button>
            </div>
          </div>
        ))}
        {!queue.length && <Text size="small">{t.smartNone}</Text>}
        {queue.length > limit && (
          <Button size="small" variant="secondary" onClick={() => setExpanded(!expanded)}>
            {expanded ? t.showLess : `${t.showAll} (${queue.length})`}
          </Button>
        )}
      </div>
    </Container>
  )
}

const storefrontOrigin = (data: any) => {
  const configured = data.recovery?.storefront_url || data.settings?.storefront_url
  if (configured) return String(configured).replace(/\/$/, "")
  if (typeof window === "undefined") return ""
  const { protocol, hostname, port } = window.location
  return port === "9000" || port === "5173"
    ? `${protocol}//${hostname}:8000`
    : window.location.origin
}

export const AbandonedRecoveryQueue = ({
  data, lang, money, post,
}: {
  data: any
  lang: Lang
  money: (n: any) => string
  post: (body: any) => Promise<any>
}) => {
  const t = T[lang]
  const [filter, setFilter] = useState("pending")
  const [copied, setCopied] = useState("")
  const [promoMsg, setPromoMsg] = useState("")
  const cfg0 = data.recovery?.config || { code: "LAMSA20", type: "fixed", value: 20, enabled: true }
  const [cfg, setCfg] = useState<any>(null)
  const draft = cfg || cfg0
  const carts: any[] = data.abandoned_carts || []
  const stats = data.recovery?.stats || {}
  const origin = storefrontOrigin(data)
  const shown = carts.filter((c) => filter === "all" || c.recovery_status === filter)
  const statusBadge = (s: string) =>
    s === "recovered" ? <Badge color="green">{t.recovered}</Badge>
    : s === "contacted" ? <Badge color="orange">{t.contacted}</Badge>
    : <Badge>{t.pending}</Badge>

  return (
    <Container>
      <Heading level="h2">{t.recTitle} ({carts.filter((c) => !c.completed_at).length})</Heading>
      <Text size="small">{t.recNote}</Text>
      {!data.recovery?.storefront_url && <Text size="small">⚠️ {t.noStorefront}</Text>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12, alignItems: "center" }}>
        {[["pending", stats.pending], ["contacted", stats.contacted], ["recovered", stats.recovered], ["all", carts.length]].map(([k, n]: any) => (
          <button key={k} onClick={() => setFilter(k)} style={{
            cursor: "pointer", borderRadius: 999, padding: "6px 12px", fontWeight: 700,
            border: "1px solid rgba(128,128,128,.4)",
            background: filter === k ? "#ccff00" : "transparent", color: filter === k ? "#111" : "inherit",
          }}>
            {t[k]} ({n ?? 0})
          </button>
        ))}
        <Text size="small">
          {t.pendingValue}: <strong>{money(stats.pending_value_mad)}</strong> · {stats.with_phone ?? 0} {t.withPhone}
          {" "}· {cfg0.code} (−{data.recovery?.discount_label || ""})
        </Text>
      </div>

      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        {shown.slice(0, 30).map((c: any) => {
          const link = c.resume_url || `${origin}${c.resume_path || ""}`
          const message = String(c.wa_message || "").split(c.resume_path || "\0").join(link)
          return (
            <div key={c.id} style={{ ...card, display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center", opacity: c.recovery_status === "recovered" ? 0.7 : 1 }}>
              <div style={{ flex: "1 1 300px", minWidth: "min(260px,100%)" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <strong>{c.name || c.phone || c.email || t.visitor}</strong>
                  {statusBadge(c.recovery_status)}
                  {c.recovery_due && c.recovery_status === "pending" && <Badge color="purple">recovery_due</Badge>}
                </div>
                <Text size="small">
                  {c.phone || c.email || ""}{c.city ? ` · ${c.city}` : ""} · {c.items_label || `${c.items} ${t.product}`}
                  {" "}· {t.subtotal}: {money(c.subtotal)} · {t.age}: {c.age_hours} {t.hours}
                  {c.utm_source ? ` · ${c.utm_source}${c.utm_campaign ? `/${c.utm_campaign}` : ""}` : ""}
                  {c.lp_handle ? ` · LP: ${c.lp_handle}` : ""}
                </Text>
                <Text size="small" style={{ wordBreak: "break-all" }}>{link}</Text>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {!!c.phone ? (
                  <a href={wa(c.phone, message)} target="_blank" rel="noreferrer"
                    onClick={() => { if (c.recovery_status === "pending") post({ action: "cart_recovery_status", cart_id: c.id, status: "contacted" }) }}>
                    <Button size="small" style={{ background: "#22c55e", color: "#fff" }}>{t.whatsapp}</Button>
                  </a>
                ) : <Text size="small">{t.noPhone}</Text>}
                <Button size="small" variant="secondary" onClick={() => {
                  navigator.clipboard?.writeText(link); setCopied(c.id)
                }}>{copied === c.id ? t.copied : t.copy}</Button>
                <a href={link} target="_blank" rel="noreferrer"><Button size="small" variant="secondary">{t.resume}</Button></a>
                {c.recovery_status === "pending" && (
                  <Button size="small" variant="secondary" onClick={() => post({ action: "cart_recovery_status", cart_id: c.id, status: "contacted" })}>{t.markContacted}</Button>
                )}
                {c.recovery_status !== "recovered" && (
                  <Button size="small" variant="secondary" onClick={() => post({ action: "cart_recovery_status", cart_id: c.id, status: "recovered" })}>{t.markRecovered}</Button>
                )}
                {c.recovery_status !== "pending" && !c.completed_at && (
                  <Button size="small" variant="secondary" onClick={() => post({ action: "cart_recovery_status", cart_id: c.id, status: "pending" })}>{t.markPending}</Button>
                )}
              </div>
            </div>
          )
        })}
        {!shown.length && <Text size="small">{t.recNone}</Text>}
      </div>

      <div style={{ ...card, marginTop: 14 }}>
        <strong>{t.cfgTitle}</strong>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
          <label style={{ display: "grid", gap: 4 }}>
            <Text size="small">{t.code}</Text>
            <Input value={draft.code} onChange={(e: any) => setCfg({ ...draft, code: e.target.value.toUpperCase() })} />
          </label>
          <label style={{ display: "grid", gap: 4 }}>
            <Text size="small">{t.value}</Text>
            <span style={{ display: "flex", gap: 6 }}>
              <select value={draft.type} onChange={(e) => setCfg({ ...draft, type: e.target.value })}
                style={{ padding: "8px 10px", borderRadius: 8, background: "transparent", color: "inherit", border: "1px solid rgba(128,128,128,.45)" }}>
                <option value="fixed">{t.fixed}</option>
                <option value="percentage">{t.percentage}</option>
              </select>
              <Input type="number" value={draft.value} style={{ width: 90 }}
                onChange={(e: any) => setCfg({ ...draft, value: Number(e.target.value) })} />
            </span>
          </label>
          <label style={{ display: "flex", gap: 6, alignItems: "center", cursor: "pointer" }}>
            <input type="checkbox" checked={draft.enabled !== false}
              onChange={(e) => setCfg({ ...draft, enabled: e.target.checked })} />
            <Text size="small">{t.enabled}</Text>
          </label>
          <Button size="small" onClick={async () => {
            try {
              const r = await post({ action: "recovery_config_save", recovery: draft })
              setPromoMsg(r?.promo?.note || r?.note || "✓")
              setCfg(null)
            } catch (e: any) {
              setPromoMsg(String(e?.message || e))
            }
          }}>{t.saveEnsure}</Button>
        </div>
        <Text size="small" style={{ marginTop: 8 }}>{t.cfgNote}</Text>
        {!!promoMsg && <Text size="small"><strong>{promoMsg}</strong></Text>}
      </div>
    </Container>
  )
}
