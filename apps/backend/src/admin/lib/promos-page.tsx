import { Container, Heading, Text, Badge, Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { FullWidthStyle, fullRoot, responsiveGrid } from "./full-width"

type Lang = "ar" | "fr" | "en"
const T: Record<Lang, any> = {
  ar: { title: "العروض والأسعار", sub: "العروض الترويجية وقوائم الأسعار في صفحة وحدة.", live: "مباشر", loading: "كنحمّل…", error: "وقع مشكل",
    promos: "العروض الترويجية", priceLists: "قوائم الأسعار", manage: "سيّر / زيد في Medusa", edit: "عدّل", active: "مفعّل", inactive: "طافي",
    code: "الكود", type: "النوع", none: "حتى حاجة ما كاينة دابا.", prices: "ثمن", starts: "كيبدا", ends: "كيسالي" },
  fr: { title: "Promotions et prix", sub: "Promotions et listes de prix en une page.", live: "En direct", loading: "Chargement…", error: "Un problème est survenu",
    promos: "Promotions", priceLists: "Listes de prix", manage: "Gérer / ajouter dans Medusa", edit: "Modifier", active: "Actif", inactive: "Inactif",
    code: "Code", type: "Type", none: "Rien pour le moment.", prices: "prix", starts: "Début", ends: "Fin" },
  en: { title: "Promotions & prices", sub: "Promotions and price lists in one page.", live: "Live", loading: "Loading…", error: "Something went wrong",
    promos: "Promotions", priceLists: "Price lists", manage: "Manage / add in Medusa", edit: "Edit", active: "Active", inactive: "Inactive",
    code: "Code", type: "Type", none: "Nothing yet.", prices: "prices", starts: "Starts", ends: "Ends" },
}
const card: React.CSSProperties = { border: "1px solid rgba(128,128,128,.25)", borderRadius: 14, padding: 16, background: "rgba(128,128,128,.06)" }

export const PromosPage = () => {
  const [lang, setLang] = useState<Lang>(() => (typeof localStorage !== "undefined" && (localStorage.getItem("cod_admin_lang") as Lang)) || "ar")
  const t = T[lang]
  useEffect(() => { const on = (e: any) => { if (["ar", "fr", "en"].includes(e.detail)) setLang(e.detail) }; window.addEventListener("lamsa-lang", on); return () => window.removeEventListener("lamsa-lang", on) }, [])
  const [tab, setTab] = useState("promos")
  const [promos, setPromos] = useState<any[] | null>(null)
  const [lists, setLists] = useState<any[] | null>(null)
  const [err, setErr] = useState("")
  useEffect(() => {
    fetch("/admin/promotions?limit=100", { credentials: "include" }).then((r) => r.ok ? r.json() : Promise.reject(r.status))
      .then((d) => setPromos(d.promotions || [])).catch((e) => setErr(String(e)))
    fetch("/admin/price-lists?limit=100", { credentials: "include" }).then((r) => r.ok ? r.json() : Promise.reject(r.status))
      .then((d) => setLists(d.price_lists || [])).catch((e) => setErr(String(e)))
  }, [])
  const tabBtn = (id: string, label: string) => (
    <button key={id} onClick={() => setTab(id)} style={{ cursor: "pointer", borderRadius: 999, padding: "8px 16px", fontWeight: 800,
      border: "1px solid rgba(128,128,128,.4)", background: tab === id ? "#ccff00" : "transparent", color: tab === id ? "#111" : "inherit" }}>{label}</button>
  )
  const fmtDate = (v: any) => v ? new Date(v).toLocaleDateString("fr-MA") : "—"
  return (
    <div className="lamsa-full" dir={lang === "ar" ? "rtl" : "ltr"} style={fullRoot}>
      <FullWidthStyle />
      <Container className="lamsa-hero" style={{ background: "linear-gradient(135deg,#15151c,#1d2410)", color: "#f5f5f0", borderRadius: 18 }}>
        <div style={{ color: "#ccff00", fontWeight: 800, letterSpacing: 2, fontSize: 12 }}>LAMSA · COD</div>
        <div className="lamsa-hero-title" style={{ fontWeight: 900, marginTop: 6 }}>{t.title}</div>
        <div style={{ opacity: .8, marginTop: 4, fontSize: 14 }}>{t.sub} <span style={{ color: "#ccff00", fontWeight: 800 }}>● {t.live}</span></div>
      </Container>
      {err && <Container><Text>{t.error} ({err})</Text></Container>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{tabBtn("promos", `${t.promos} (${promos?.length ?? "…"})`)}{tabBtn("lists", `${t.priceLists} (${lists?.length ?? "…"})`)}</div>
      {tab === "promos" && (
        <Container>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Heading level="h2">{t.promos}</Heading>
            <a href="/app/promotions" style={{ textDecoration: "none" }}><Button variant="secondary">{t.manage}</Button></a>
          </div>
          {!promos && <Text>{t.loading}</Text>}
          <div style={{ ...responsiveGrid(280), marginTop: 14 }}>
            {(promos || []).map((p: any) => (
              <div key={p.id} style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                  <strong dir="ltr">{p.code}</strong>
                  <Badge color={p.status === "active" ? "green" : "grey"}>{p.status === "active" ? t.active : t.inactive}</Badge>
                </div>
                <Text size="small">{t.type}: {p.type}{p.is_automatic ? " · auto" : ""}</Text>
                <div style={{ marginTop: 10 }}><a href={`/app/promotions/${p.id}`} style={{ textDecoration: "none" }}><Button size="small" variant="secondary">{t.edit}</Button></a></div>
              </div>
            ))}
          </div>
          {promos && !promos.length && <Text>{t.none}</Text>}
        </Container>
      )}
      {tab === "lists" && (
        <Container>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Heading level="h2">{t.priceLists}</Heading>
            <a href="/app/price-lists" style={{ textDecoration: "none" }}><Button variant="secondary">{t.manage}</Button></a>
          </div>
          {!lists && <Text>{t.loading}</Text>}
          <div style={{ ...responsiveGrid(280), marginTop: 14 }}>
            {(lists || []).map((p: any) => (
              <div key={p.id} style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                  <strong>{p.title || p.name}</strong>
                  <Badge color={p.status === "active" ? "green" : "grey"}>{p.status === "active" ? t.active : t.inactive}</Badge>
                </div>
                <Text size="small">{t.type}: {p.type} · {t.starts}: {fmtDate(p.starts_at)} · {t.ends}: {fmtDate(p.ends_at)}</Text>
                <div style={{ marginTop: 10 }}><a href={`/app/price-lists/${p.id}`} style={{ textDecoration: "none" }}><Button size="small" variant="secondary">{t.edit}</Button></a></div>
              </div>
            ))}
          </div>
          {lists && !lists.length && <Text>{t.none}</Text>}
        </Container>
      )}
    </div>
  )
}
