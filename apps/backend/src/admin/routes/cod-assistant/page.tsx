import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Sparkles } from "@medusajs/icons"
import { Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useRef, useState } from "react"
import { FullWidthStyle, fullRoot } from "../../lib/full-width"

type Lang = "ar" | "fr" | "en"
type Proposal = {
  type: string
  label_ar: string
  label_fr: string
  token: string | null
  state?: "pending" | "done" | "cancelled" | "error"
  result?: string
}
type Msg = { role: "user" | "assistant"; text: string; proposals?: Proposal[] }

const T: Record<Lang, any> = {
  ar: {
    title: "مساعد لمسة", live: "مباشر",
    sub: "سول بالدارجة ولا بالفرنسية على الربح، المبيعات، الستوك، الطلبات والزبناء — الجواب من قاعدة البيانات مباشرة، بلا مفتاح خارجي.",
    placeholder: "مثلاً: شحال ربحنا هاد السيمانة؟",
    send: "صيفط", thinking: "كنقلب في قاعدة البيانات…",
    confirm: "أكّد التنفيذ", cancel: "إلغاء", cancelled: "تلغى — ما تبدل والو.",
    engineRules: "المحرك: قواعد محلية (بلا مفتاح)", engineAi: "المحرك: قواعد محلية + OpenAI للأسئلة الحرة",
    settings: "إعدادات OpenAI (اختيارية)", settingsNote: "طافية افتراضياً. المساعد كيخدم كامل بلا بيها؛ OpenAI غير كيصيغ جواب الأسئلة الحرة من نفس الأرقام. المفتاح كيبقى في الخادم وما كيبانش هنا.",
    enable: "فعّل OpenAI", model: "الموديل", key: "مفتاح OpenAI (خليه خاوي باش يبقى الحالي)",
    keySet: "المفتاح محفوظ في الخادم", keyNone: "حتى مفتاح ما محفوظ", clearKey: "حيّد المفتاح",
    save: "حفظ الإعدادات", saved: "تحفظات الإعدادات ✓",
    hello: "سلام! أنا مساعد لمسة 🤖 مربوط مباشرة بقاعدة البيانات. سولني ولا كليكي على اقتراح:",
    err: "وقع مشكل — تأكد أن الباك إند خدام وعاود المحاولة.",
    noPerm: "ما عندكش صلاحية المساعد — طلب من المدير يفعّل ليك «مساعد لمسة» في الأدوار والصلاحيات.",
  },
  fr: {
    title: "Assistant LAMSA", live: "En direct",
    sub: "Demandez en darija ou en français : bénéfices, ventes, stock, commandes, clients — réponses en direct de la base, sans clé externe.",
    placeholder: "Ex. : combien on a gagné cette semaine ?",
    send: "Envoyer", thinking: "Je cherche dans la base…",
    confirm: "Confirmer", cancel: "Annuler", cancelled: "Annulé — rien n'a changé.",
    engineRules: "Moteur : règles locales (sans clé)", engineAi: "Moteur : règles locales + OpenAI (questions libres)",
    settings: "Réglages OpenAI (optionnel)", settingsNote: "Désactivé par défaut. L'assistant fonctionne entièrement sans ; OpenAI ne fait que formuler les réponses libres à partir des mêmes chiffres. La clé reste sur le serveur et n'est jamais affichée.",
    enable: "Activer OpenAI", model: "Modèle", key: "Clé OpenAI (vide = garder l'actuelle)",
    keySet: "Clé enregistrée sur le serveur", keyNone: "Aucune clé enregistrée", clearKey: "Supprimer la clé",
    save: "Enregistrer", saved: "Réglages enregistrés ✓",
    hello: "Bonjour ! Je suis l'assistant LAMSA 🤖 connecté en direct à la base. Posez une question ou cliquez une suggestion :",
    err: "Un problème est survenu — vérifiez le backend et réessayez.",
    noPerm: "Pas d'accès à l'assistant — demandez à l'admin d'activer « Assistant LAMSA » dans les rôles.",
  },
  en: {
    title: "LAMSA Assistant", live: "Live",
    sub: "Ask in Darija or French about profit, sales, stock, orders and customers — answers straight from the database, no external key.",
    placeholder: "E.g. how much did we earn this week?",
    send: "Send", thinking: "Searching the database…",
    confirm: "Confirm", cancel: "Cancel", cancelled: "Cancelled — nothing changed.",
    engineRules: "Engine: local rules (no key)", engineAi: "Engine: local rules + OpenAI (free-form)",
    settings: "OpenAI settings (optional)", settingsNote: "Off by default. The assistant works fully without it; OpenAI only phrases free-form answers from the same numbers. The key stays on the server and is never shown here.",
    enable: "Enable OpenAI", model: "Model", key: "OpenAI key (empty keeps current)",
    keySet: "Key saved on server", keyNone: "No key saved", clearKey: "Remove key",
    save: "Save settings", saved: "Settings saved ✓",
    hello: "Hi! I'm the LAMSA assistant 🤖 connected live to the database. Ask me or tap a suggestion:",
    err: "Something went wrong — check the backend and retry.",
    noPerm: "No assistant permission — ask the admin to enable “LAMSA Assistant” in roles.",
  },
}

const btn = (volt = false): React.CSSProperties => ({
  cursor: "pointer", borderRadius: 10, padding: "8px 14px", fontWeight: 800,
  border: "1px solid rgba(128,128,128,.4)",
  background: volt ? "#ccff00" : "rgba(128,128,128,.12)", color: volt ? "#111" : "inherit",
})
const chip: React.CSSProperties = {
  cursor: "pointer", borderRadius: 999, padding: "6px 12px", fontSize: 13,
  border: "1px solid rgba(128,128,128,.4)", background: "rgba(128,128,128,.08)", color: "inherit",
}
const inp: React.CSSProperties = {
  padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(128,128,128,.4)",
  background: "rgba(0,0,0,.25)", color: "inherit", width: "100%",
}

const Page = () => {
  const [lang, setLang] = useState<Lang>("ar")
  const [status, setStatus] = useState<any>(null)
  const [denied, setDenied] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [aiEnabled, setAiEnabled] = useState(false)
  const [aiModel, setAiModel] = useState("gpt-4o-mini")
  const [aiKey, setAiKey] = useState("")
  const [settingsMsg, setSettingsMsg] = useState("")
  const bottomRef = useRef<HTMLDivElement>(null)
  const t = T[lang]
  const askLang = lang === "fr" ? "fr" : "ar"

  useEffect(() => {
    try {
      const s = localStorage.getItem("cod_admin_lang")
      if (s === "ar" || s === "fr" || s === "en") setLang(s)
    } catch {}
    const on = (e: any) => e.detail && setLang(e.detail)
    window.addEventListener("lamsa-lang", on)
    fetch("/admin/assistant", { credentials: "include" })
      .then(async (r) => {
        if (r.status === 403) { setDenied(true); return null }
        return r.ok ? r.json() : null
      })
      .then((d) => {
        if (!d) return
        setStatus(d)
        setAiEnabled(!!d.openai?.enabled)
        setAiModel(d.openai?.model || "gpt-4o-mini")
      })
      .catch(() => {})
    return () => window.removeEventListener("lamsa-lang", on)
  }, [])

  useEffect(() => {
    setMsgs((m) => (m.length ? m : [{ role: "assistant", text: t.hello }]))
  }, [lang, t.hello])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [msgs, busy])

  const ask = async (raw: string) => {
    const message = raw.trim()
    if (!message || busy) return
    setInput("")
    setMsgs((m) => [...m, { role: "user", text: message }])
    setBusy(true)
    try {
      const r = await fetch("/admin/assistant", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ask", message, lang: askLang }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.message || String(r.status))
      setMsgs((m) => [...m, {
        role: "assistant", text: d.text || "—",
        proposals: (d.proposed_actions || []).map((p: any) => ({ ...p, state: "pending" })),
      }])
    } catch {
      setMsgs((m) => [...m, { role: "assistant", text: t.err }])
    } finally {
      setBusy(false)
    }
  }

  const decide = async (mi: number, pi: number, confirm: boolean) => {
    const proposal = msgs[mi]?.proposals?.[pi]
    if (!proposal || proposal.state !== "pending") return
    if (!confirm) {
      setMsgs((m) => m.map((msg, i) => i !== mi ? msg : {
        ...msg,
        proposals: msg.proposals?.map((p, j) =>
          j === pi ? { ...p, state: "cancelled" as const, result: t.cancelled } : p),
      }))
      return
    }
    setBusy(true)
    try {
      const r = await fetch("/admin/assistant", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm_action", token: proposal.token }),
      })
      const d = await r.json().catch(() => ({}))
      const result = r.ok
        ? (askLang === "fr" ? d.message_fr : d.message_ar) || "✓"
        : (askLang === "fr" ? d.message_fr : d.message_ar) || d.message || t.err
      setMsgs((m) => m.map((msg, i) => i !== mi ? msg : {
        ...msg,
        proposals: msg.proposals?.map((p, j) =>
          j === pi ? { ...p, state: r.ok ? "done" as const : "error" as const, result } : p),
      }))
    } catch {
      setMsgs((m) => m.map((msg, i) => i !== mi ? msg : {
        ...msg,
        proposals: msg.proposals?.map((p, j) =>
          j === pi ? { ...p, state: "error" as const, result: t.err } : p),
      }))
    } finally {
      setBusy(false)
    }
  }

  const saveSettings = async (clearKey = false) => {
    setBusy(true)
    try {
      const r = await fetch("/admin/assistant", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "settings_save",
          openai_enabled: aiEnabled,
          openai_model: aiModel,
          openai_key: clearKey ? null : aiKey.trim() || undefined,
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.message || String(r.status))
      setAiKey("")
      setStatus((s: any) => ({ ...s, openai: d.openai, engine: d.openai.enabled && d.openai.has_key ? "rules+openai" : "rules" }))
      setSettingsMsg(t.saved)
    } catch {
      setSettingsMsg(t.err)
    } finally {
      setBusy(false)
    }
  }

  const suggestions: string[] = status?.suggestions?.[askLang] || []

  return (
    <div className="lamsa-full" style={fullRoot} dir={lang === "ar" ? "rtl" : "ltr"}>
      <FullWidthStyle />
      <Container>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <Heading level="h1">{t.title} <span style={{ color: "#ccff00", fontSize: 13 }}>● {t.live}</span></Heading>
            <Text>{t.sub}</Text>
            <Text size="small" style={{ opacity: 0.75 }}>
              {status?.engine === "rules+openai" ? t.engineAi : t.engineRules}
            </Text>
          </div>
          {status?.can_settings && (
            <button style={btn()} onClick={() => setShowSettings((v) => !v)}>⚙ {t.settings}</button>
          )}
        </div>

        {showSettings && status?.can_settings && (
          <div style={{ border: "1px solid rgba(128,128,128,.3)", borderRadius: 14, padding: 16, marginTop: 14, display: "grid", gap: 10 }}>
            <Text size="small">{t.settingsNote}</Text>
            <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
              <input type="checkbox" checked={aiEnabled} onChange={(e) => setAiEnabled(e.target.checked)} />
              {t.enable} · {status.openai?.has_key ? t.keySet : t.keyNone}
            </label>
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit,minmax(min(220px,100%),1fr))" }}>
              <label>{t.model}<input style={inp} value={aiModel} onChange={(e) => setAiModel(e.target.value)} dir="ltr" /></label>
              <label>{t.key}<input style={inp} type="password" value={aiKey} onChange={(e) => setAiKey(e.target.value)} dir="ltr" autoComplete="off" placeholder="sk-…" /></label>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <button style={btn(true)} disabled={busy} onClick={() => saveSettings(false)}>{t.save}</button>
              {status.openai?.has_key && (
                <button style={btn()} disabled={busy} onClick={() => saveSettings(true)}>{t.clearKey}</button>
              )}
              {settingsMsg && <span>{settingsMsg}</span>}
            </div>
          </div>
        )}

        {denied ? (
          <Text style={{ marginTop: 16 }}>{t.noPerm}</Text>
        ) : (
          <>
            <div style={{ display: "grid", gap: 10, marginTop: 16, maxHeight: "58vh", overflowY: "auto", paddingInlineEnd: 4 }}>
              {msgs.map((m, mi) => (
                <div key={mi} style={{
                  justifySelf: m.role === "user" ? "end" : "start",
                  maxWidth: "min(760px, 92%)",
                  border: "1px solid rgba(128,128,128,.3)",
                  borderRadius: 16,
                  padding: "10px 14px",
                  background: m.role === "user" ? "rgba(204,255,0,.14)" : "rgba(128,128,128,.07)",
                  whiteSpace: "pre-wrap", lineHeight: 1.7,
                }}>
                  <div>{m.text}</div>
                  {(m.proposals || []).map((p, pi) => (
                    <div key={pi} style={{
                      marginTop: 10, border: "1px dashed rgba(204,255,0,.55)",
                      borderRadius: 12, padding: 10, display: "grid", gap: 8,
                    }}>
                      <b>{askLang === "fr" ? p.label_fr : p.label_ar}</b>
                      {p.state === "pending" && p.token ? (
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button style={btn(true)} disabled={busy} onClick={() => decide(mi, pi, true)}>✓ {t.confirm}</button>
                          <button style={btn()} disabled={busy} onClick={() => decide(mi, pi, false)}>{t.cancel}</button>
                        </div>
                      ) : (
                        <span>{p.state === "done" ? "✅ " : p.state === "error" ? "⚠️ " : ""}{p.result || t.cancelled}</span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
              {busy && <div style={{ justifySelf: "start", opacity: 0.8 }}>{t.thinking}</div>}
              <div ref={bottomRef} />
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              {suggestions.map((s) => (
                <button key={s} style={chip} disabled={busy} onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <input
                style={{ ...inp, flex: 1 }}
                value={input}
                placeholder={t.placeholder}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") ask(input) }}
              />
              <button style={btn(true)} disabled={busy || !input.trim()} onClick={() => ask(input)}>
                {t.send}
              </button>
            </div>
          </>
        )}
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  icon: Sparkles,
  label: "lamsaMenu.assistant",
  rank: 2,
  translationNs: "translation",
})
export default Page
