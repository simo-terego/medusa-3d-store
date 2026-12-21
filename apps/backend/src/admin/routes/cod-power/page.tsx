import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Bolt } from "@medusajs/icons"
import { Container, Heading, Text, Badge } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { FullWidthStyle, fullRoot, responsiveGrid } from "../../lib/full-width"

type Lang = "ar" | "fr" | "en"
const T: Record<Lang, any> = {
  ar: { title: "قوة Medusa ⚡", sub: "المحرك خدام مباشرة: أحداث، workflows، مهام مجدولة، كاش، وسرعة API — أرقام حقيقية مقاسة، كتتحدث كل 5 ثواني.", live: "مباشر", viewers: "زائر دابا", views: "مشاهدة منتج", ordersToday: "طلبات اليوم", unconf: "ما تأكدوش", products: "منتج منشور", carts: "سلة للاسترجاع", cache: "كاش البحث", hit: "نسبة الإصابة", index: "منتج في الفهرس", api: "سرعة API (متوسط / p95)", calls: "استدعاء", engine: "المحرك — شنو خدام", workflows: "Workflows — آخر التشغيلات", jobs: "المهام المجدولة", log: "سجل الأحداث المباشر", searches: "بحث فوري تخدم", recs: "توصية تخدمات", server: "السيرفر", uptime: "مدة التشغيل", memory: "الذاكرة", sse: "متصل بالمباشر SSE", empty: "مازال ما كاين — دير طلب تجريبي من المتجر وغادي يبان هنا في ثواني", topSearch: "أكثر ما تقلب", topViewed: "الأكثر مشاهدة", ms: "ms", sec: "ثانية" },
  fr: { title: "Puissance Medusa ⚡", sub: "Moteur en direct : événements, workflows, jobs, cache, vitesse API — chiffres réels mesurés, maj 5s.", live: "En direct", viewers: "visiteurs", views: "vues produits", ordersToday: "commandes du jour", unconf: "non confirmées", products: "produits publiés", carts: "paniers à récupérer", cache: "Cache recherche", hit: "taux de hit", index: "produits indexés", api: "Vitesse API (moy / p95)", calls: "appels", engine: "Moteur — actif", workflows: "Workflows — derniers runs", jobs: "Jobs planifiés", log: "Journal d'événements", searches: "recherches servies", recs: "recommandations servies", server: "Serveur", uptime: "uptime", memory: "mémoire", sse: "connectés SSE", empty: "Rien encore — passez une commande test", topSearch: "Recherches top", topViewed: "Plus vus", ms: "ms", sec: "s" },
  en: { title: "Medusa Power ⚡", sub: "Engine live: events, workflows, jobs, cache, API speed — real measured numbers, refresh 5s.", live: "Live", viewers: "visitors now", views: "product views", ordersToday: "orders today", unconf: "unconfirmed", products: "published products", carts: "carts to recover", cache: "Search cache", hit: "hit rate", index: "indexed products", api: "API speed (avg / p95)", calls: "calls", engine: "Engine — running", workflows: "Workflows — latest runs", jobs: "Scheduled jobs", log: "Live event log", searches: "searches served", recs: "recommendations served", server: "Server", uptime: "uptime", memory: "memory", sse: "SSE connected", empty: "Nothing yet — place a test order", topSearch: "Top searches", topViewed: "Top viewed", ms: "ms", sec: "s" },
}
const card: React.CSSProperties = { border: "1px solid #30303a", background: "#1a1a20", borderRadius: 16, padding: 16, color: "#f2f2f2" }
const big: React.CSSProperties = { fontSize: 30, fontWeight: 900, color: "#ccff00", lineHeight: 1.1 }
const lbl: React.CSSProperties = { color: "#a1a1aa", fontSize: 13, marginTop: 4 }
const ago = (at: number) => { const s = Math.max(0, Math.round((Date.now() - at) / 1000)); return s < 60 ? `${s}s` : s < 3600 ? `${Math.round(s / 60)}m` : `${Math.round(s / 3600)}h` }

const PowerPage = () => {
  const [lang, setLang] = useState<Lang>(() => (typeof localStorage !== "undefined" && (localStorage.getItem("cod_admin_lang") as Lang)) || "ar")
  const [d, setD] = useState<any>(null)
  useEffect(() => { const on = (e: any) => { if (["ar", "fr", "en"].includes(e.detail)) setLang(e.detail) }; window.addEventListener("lamsa-lang", on); return () => window.removeEventListener("lamsa-lang", on) }, [])
  useEffect(() => {
    let stop = false
    const load = () => fetch("/admin/power", { credentials: "include" }).then(r => r.ok ? r.json() : null).then(x => { if (!stop && x) setD(x) }).catch(() => {})
    load(); const iv = setInterval(load, 5000)
    return () => { stop = true; clearInterval(iv) }
  }, [])
  const t = T[lang]
  if (!d) return <div className="lamsa-full" style={fullRoot}><FullWidthStyle /><Container><Text>…</Text></Container></div>
  const kpis = [
    [d.viewers_now, t.viewers], [d.total_views, t.views], [d.db.orders_today, t.ordersToday],
    [d.db.orders_unconfirmed, t.unconf], [d.db.products_published, t.products], [d.db.carts_recovery_due, t.carts],
    [d.searches_served, t.searches], [d.recommendations_served, t.recs],
  ]
  return (
    <div className="lamsa-full" dir={lang === "ar" ? "rtl" : "ltr"} style={fullRoot}>
      <FullWidthStyle />
      <Container className="lamsa-hero" style={{ background: "linear-gradient(135deg,#121216,#1d2405)", border: "1px solid #3f4a12", borderRadius: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <Heading className="lamsa-hero-title" style={{ color: "#f2f2f2" }}>{t.title}</Heading>
          <Badge color="green">● {t.live} · {d.took_ms}{t.ms}</Badge>
        </div>
        <Text style={{ color: "#d4d4d8", marginTop: 6 }}>{t.sub}</Text>
        <Text style={{ color: "#a1a1aa", marginTop: 8, fontSize: 13 }}>
          {t.server}: Node {d.server.node} · {t.uptime} {Math.round(d.server.process_uptime_s / 60)}m · {t.memory} {d.server.memory_mb}MB · {t.sse}: {d.server.sse_listeners}
        </Text>
      </Container>

      <div style={responsiveGrid(150)}>
        {kpis.map(([v, l]: any, i: number) => <div key={i} style={card}><div style={big}>{v}</div><div style={lbl}>{l}</div></div>)}
      </div>

      <div style={responsiveGrid(340)}>
        <div style={card}>
          <Heading level="h2">{t.engine}</Heading>
          {(d.engine || []).map((e: any, i: number) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "10px 0", borderBottom: "1px solid #26262e" }}>
              <div><b>{e.name}</b><div style={lbl}>{e.detail}</div></div><Badge color="green">{e.status}</Badge>
            </div>))}
          <div style={{ marginTop: 14 }}>
            <b>{t.cache}</b>
            <div style={{ height: 12, background: "#26262e", borderRadius: 99, overflow: "hidden", margin: "8px 0" }}>
              <div style={{ width: `${d.cache.hit_rate ?? 0}%`, height: "100%", background: "#ccff00", transition: "width .5s" }} />
            </div>
            <Text size="small">{t.hit}: <b>{d.cache.hit_rate == null ? "—" : d.cache.hit_rate + "%"}</b> · {d.cache.hits} hits / {d.cache.misses} miss · {d.cache.index_size} {t.index}</Text>
          </div>
        </div>

        <div style={card}>
          <Heading level="h2">{t.api}</Heading>
          {(d.api || []).length === 0 && <Text style={lbl}>{t.empty}</Text>}
          {(d.api || []).map((a: any, i: number) => (
            <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid #26262e" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><code>{a.route}</code><b style={{ color: "#ccff00" }}>{a.avg_ms}{t.ms} / {a.p95_ms}{t.ms}</b></div>
              <div style={{ height: 8, background: "#26262e", borderRadius: 99, overflow: "hidden", marginTop: 6 }}>
                <div style={{ width: `${Math.min(100, a.avg_ms)}%`, height: "100%", background: a.avg_ms < 50 ? "#22c55e" : a.avg_ms < 200 ? "#facc15" : "#f87171" }} />
              </div>
              <div style={lbl}>{a.calls} {t.calls} · last {a.last_ms}{t.ms}</div>
            </div>))}
          <div style={{ marginTop: 12 }}><b>{t.topSearch}</b>
            {(d.top_searches || []).slice(0, 5).map((s: any, i: number) => <div key={i} style={lbl}>“{s.q}” × {s.count}</div>)}
          </div>
        </div>
      </div>

      <div style={responsiveGrid(340)}>
        <div style={card}>
          <Heading level="h2">{t.workflows}</Heading>
          {(d.workflows || []).length === 0 && <Text style={lbl}>{t.empty}</Text>}
          {(d.workflows || []).map((w: any, i: number) => (
            <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid #26262e" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><b>{w.name}</b><Badge color="green">{w.ms}{t.ms} · {ago(w.at)}</Badge></div>
              {w.steps.map((s: string, j: number) => <div key={j} style={lbl}>✓ {s}</div>)}
            </div>))}
          <Heading level="h2" style={{ marginTop: 16 }}>{t.jobs}</Heading>
          {(d.jobs || []).length === 0 && <Text style={lbl}>abandoned-cart-recovery · */30 · —</Text>}
          {(d.jobs || []).map((j: any, i: number) => <div key={i} style={lbl}>⏰ {j.name} — {j.detail} · {j.ms}{t.ms} · {ago(j.at)}</div>)}
        </div>
        <div style={card}>
          <Heading level="h2">{t.log}</Heading>
          {(d.power_log || []).length === 0 && <Text style={lbl}>{t.empty}</Text>}
          {(d.power_log || []).map((e: any, i: number) => (
            <div key={i} style={{ display: "flex", gap: 8, padding: "8px 0", borderBottom: "1px solid #26262e", alignItems: "baseline" }}>
              <Badge color={e.kind === "workflow" ? "green" : e.kind === "pixel" ? "purple" : e.kind === "whatsapp" ? "green" : "blue"}>{e.kind}</Badge>
              <div style={{ flex: 1 }}><b>{e.label}</b>{e.detail && <div style={lbl}>{e.detail}</div>}</div>
              <span style={lbl}>{e.ms != null ? `${e.ms}${t.ms} · ` : ""}{ago(e.at)}</span>
            </div>))}
        </div>
      </div>
    </div>
  )
}
export default PowerPage
export const config = defineRouteConfig({ icon: Bolt, label: "lamsaMenu.power", rank: 9.5 as any, translationNs: "translation" })
