import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Badge, Button, Input } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"

const STAGE_AR: Record<string, string> = {
  new: "جديد", calling: "كنعيطو", confirmed: "تأكد", ready_to_ship: "جاهز",
  dispatched: "تصيفط", delivered: "توصل", returned: "رجع", cancelled: "تلغى",
}
const STAGE_COLOR: Record<string, string> = {
  new: "#38bdf8", calling: "#facc15", confirmed: "#a3e635", ready_to_ship: "#34d399",
  dispatched: "#818cf8", delivered: "#22c55e", returned: "#fb923c", cancelled: "#f87171",
}
const money = (n: any) => `${Number(n || 0).toLocaleString("fr-MA", { maximumFractionDigits: 0 })} د.م.`
const card: React.CSSProperties = {
  border: "1px solid rgba(128,128,128,.25)", borderRadius: 14, padding: 16,
  background: "rgba(128,128,128,.06)",
}
const grid = (min: number): React.CSSProperties => ({
  display: "grid", gap: 12, gridTemplateColumns: `repeat(auto-fit,minmax(${min}px,1fr))`,
})

const CodPage = () => {
  const [data, setData] = useState<any>(null)
  const [err, setErr] = useState("")
  const [q, setQ] = useState("")
  const [stageFilter, setStageFilter] = useState("all")
  const [busy, setBusy] = useState("")
  const load = () =>
    fetch("/admin/cod", { credentials: "include" })
      .then(async (r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
      .then(setData).catch((e) => setErr(String(e)))
  useEffect(() => { load() }, [])
  const update = async (order_id: string, patch: any) => {
    setBusy(order_id)
    try {
      const r = await fetch("/admin/cod", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id, ...patch }),
      })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      await load()
    } catch (e) { setErr(String(e)) } finally { setBusy("") }
  }
  const orders = useMemo(() => {
    if (!data) return []
    const needle = q.trim().toLowerCase()
    return data.orders.filter((o: any) =>
      (stageFilter === "all" || o.stage === stageFilter) &&
      (!needle || [o.name, o.phone, o.city, String(o.display_id)].join(" ").toLowerCase().includes(needle)))
  }, [data, q, stageFilter])

  if (err && !data) return <Container dir="rtl"><Heading>وقع مشكل</Heading><Text>{err}</Text><Button onClick={load}>عاود المحاولة</Button></Container>
  if (!data) return <Container dir="rtl"><Text>كنحمّل لوحة COD…</Text></Container>

  const today = new Date().toDateString()
  const kpis = [
    { label: "طلبات اليوم", value: data.orders.filter((o: any) => new Date(o.created_at).toDateString() === today).length, hint: "طلب جديد دخل اليوم" },
    { label: "تأكدو", value: (data.stage_counts.confirmed || 0) + (data.stage_counts.ready_to_ship || 0) + (data.stage_counts.dispatched || 0), hint: "جاهزين ولا في الطريق" },
    { label: "توصلو وتخلصو", value: data.stage_counts.delivered || 0, hint: money(data.ledger.delivered_total) },
    { label: "فلوس في الطريق", value: money(data.ledger.cash_to_collect), hint: "غادي تجمع عند التوصيل" },
    { label: "الصافي بعد التوصيل", value: money(data.ledger.net_after_shipping), hint: `التوصيل: ${money(data.ledger.delivered_shipping)}` },
  ]
  const products = data.products.filter((p: any) => p.status === "published" || p.photo_warning || p.commission_mad || p.supplier)

  return (
    <div dir="rtl" style={{ display: "grid", gap: 16, maxWidth: 1280, margin: "0 auto" }}>
      <Container>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <Heading>COD — الطلبات والفلوس</Heading>
            <Text size="small">أكّد بالتيليفون، صيفط، واجمع الفلوس عند التوصيل. كلشي في بلاصة وحدة.</Text>
          </div>
          <Button variant="secondary" onClick={load}>تحديث</Button>
        </div>
        <div style={{ ...grid(170), marginTop: 16 }}>
          {kpis.map((k) => (
            <div key={k.label} style={{ ...card, borderTop: "3px solid #ccff00" }}>
              <Text size="small">{k.label}</Text>
              <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.3 }}>{k.value}</div>
              <Text size="small">{k.hint}</Text>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 16 }}>
          <button onClick={() => setStageFilter("all")} style={{ cursor: "pointer", borderRadius: 999, padding: "6px 12px", border: "1px solid rgba(128,128,128,.4)", background: stageFilter === "all" ? "#ccff00" : "transparent", color: stageFilter === "all" ? "#111" : "inherit", fontWeight: 700 }}>
            الكل ({data.orders.length})
          </button>
          {data.stages.map((s: string) => (
            <button key={s} onClick={() => setStageFilter(s)} style={{ cursor: "pointer", borderRadius: 999, padding: "6px 12px", border: `1px solid ${STAGE_COLOR[s]}`, background: stageFilter === s ? STAGE_COLOR[s] : "transparent", color: stageFilter === s ? "#111" : "inherit", fontWeight: 700 }}>
              {STAGE_AR[s]} ({data.stage_counts[s] || 0})
            </button>
          ))}
        </div>
      </Container>

      <Container>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <Heading level="h2">الطلبات ({orders.length})</Heading>
          <div style={{ minWidth: 260, flex: "0 1 360px" }}>
            <Input placeholder="قلّب بالاسم، التيليفون، المدينة ولا رقم الطلب…" value={q} onChange={(e: any) => setQ(e.target.value)} />
          </div>
        </div>
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          {orders.map((o: any) => (
            <div key={o.id} style={{ ...card, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ minWidth: 240, flex: 1 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <strong>#{o.display_id} · {o.name || "زبون"}</strong>
                  <Badge style={{ background: STAGE_COLOR[o.stage], color: "#111" }}>{STAGE_AR[o.stage]}</Badge>
                  {o.phone_risk !== "ok" && <Badge color="red">خطر الهاتف: {o.phone_risk}</Badge>}
                </div>
                <Text size="small">{o.city} · {o.phone} · {new Date(o.created_at).toLocaleString("fr-MA")}</Text>
                {!!o.items?.length && <Text size="small">{o.items.join("، ")}</Text>}
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{money(o.total)}</div>
                <Text size="small">توصيل {money(o.shipping)}</Text>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                <select aria-label="مرحلة الطلب" value={o.stage} disabled={busy === o.id}
                  onChange={(e) => update(o.id, { stage: e.target.value })}
                  style={{ padding: "7px 10px", borderRadius: 8, background: "transparent", color: "inherit", border: "1px solid rgba(128,128,128,.45)" }}>
                  {data.stages.map((s: string) => <option key={s} value={s}>{STAGE_AR[s]}</option>)}
                </select>
                <Button size="small" variant="secondary" disabled={busy === o.id} onClick={() => update(o.id, { call_attempts: o.call_attempts + 1 })}>
                  عيّطت ({o.call_attempts})
                </Button>
                {!!o.phone && <a href={`tel:${o.phone}`}><Button size="small" variant="secondary">اتصال</Button></a>}
                {!!o.phone && (
                  <a href={`https://wa.me/212${String(o.phone).replace(/\D/g, "").replace(/^212/, "").replace(/^0/, "")}`} target="_blank" rel="noreferrer">
                    <Button size="small" style={{ background: "#22c55e", color: "#fff" }}>واتساب</Button>
                  </a>
                )}
              </div>
            </div>
          ))}
          {!orders.length && <Text>حتى طلب ما كاين بهاد الفلتر.</Text>}
        </div>
      </Container>

      <div style={grid(340)}>
        <Container>
          <Heading level="h2">المنتجات — الربح والصور</Heading>
          <div style={{ display: "grid", gap: 8, marginTop: 12, maxHeight: 520, overflowY: "auto" }}>
            {products.slice(0, 60).map((p: any) => (
              <div key={p.id} style={{ ...card, padding: 12 }}>
                <strong>{p.title}</strong>
                <Text size="small">
                  {p.status === "published" ? "منشور" : "مسودة"} · صور {p.photos}{p.photo_warning ? " — خاص بزاف ديال الصور" : ""}
                  {p.price_mad ? ` · ثمن ${money(p.price_mad)}` : ""}
                  {p.cost_mad ? ` · كلفة ${money(p.cost_mad)}` : ""}
                  {p.margin_mad != null ? ` · هامش ${money(p.margin_mad)}` : ""}
                  {p.commission_mad ? ` · عمولة ${money(p.commission_mad)}` : ""}
                  {p.supplier ? ` · ${p.supplier}` : ""}
                </Text>
              </div>
            ))}
            {!products.length && <Text>حتى منتج ما كاين.</Text>}
          </div>
        </Container>

        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <Container>
            <Heading level="h2">سلال متروكة ({data.abandoned_carts.length})</Heading>
            <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
              {data.abandoned_carts.slice(0, 12).map((c: any) => (
                <div key={c.id} style={{ ...card, padding: 12, display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <Text size="small">{c.phone || c.email || "زائر"} · {c.items} منتج · {new Date(c.created_at).toLocaleString("fr-MA")}</Text>
                  {!!c.phone && <a href={`https://wa.me/212${String(c.phone).replace(/\D/g, "").replace(/^212/, "").replace(/^0/, "")}`} target="_blank" rel="noreferrer">واتساب</a>}
                </div>
              ))}
              {!data.abandoned_carts.length && <Text size="small">حتى سلة متروكة ما كاينة.</Text>}
            </div>
          </Container>
          <Container>
            <Heading level="h2">إعدادات COD</Heading>
            <div style={{ display: "grid", gap: 6, marginTop: 12 }}>
              {data.settings.zones.map((z: any) => (
                <div key={z.code} style={{ display: "flex", justifyContent: "space-between" }}>
                  <Text size="small">{z.name}</Text><strong>{money(z.feeMad)}</strong>
                </div>
              ))}
              <Text size="small">توصيل مجاني فوق {money(data.settings.free_shipping_threshold_mad)} · الولاء: نقطة لكل {data.settings.loyalty.earnMadPerPoint} د.م.، {data.settings.loyalty.pointsPer10Mad} نقطة = 10 د.م.</Text>
              <Text size="small">{data.settings.promotions_note}</Text>
            </div>
          </Container>
        </div>
      </div>
      {!!err && <Container><Text>{err}</Text></Container>}
    </div>
  )
}
export const config = defineRouteConfig({ label: "COD — الطلبات والفلوس" })
export default CodPage
