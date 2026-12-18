import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Badge, Button, } from "@medusajs/ui"
import { useEffect, useState } from "react"

const STAGE_AR: Record<string,string> = { new:"جديد", calling:"كنعيطو", confirmed:"تأكد", ready_to_ship:"جاهز", dispatched:"تصيفط", delivered:"توصل", returned:"رجع", cancelled:"تلغى" }

const CodPage = () => {
  const [data, setData] = useState<any>(null)
  const [err, setErr] = useState("")
  const load = () => fetch("/admin/cod", { credentials: "include" }).then(r => r.json()).then(setData).catch(e => setErr(String(e)))
  useEffect(() => { load() }, [])
  const update = async (order_id: string, patch: any) => {
    await fetch("/admin/cod", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_id, ...patch }) })
    load()
  }
  if (err) return <Container><Text>{err}</Text></Container>
  if (!data) return <Container><Text>كنحمّل…</Text></Container>
  return (
    <div dir="rtl" style={{ display:"grid", gap:16 }}>
      <Container>
        <Heading>طلبات COD — التأكيد والتوصيل</Heading>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", margin:"12px 0" }}>
          {data.stages.map((s:string) => <Badge key={s}>{STAGE_AR[s]}: {data.stage_counts[s]||0}</Badge>)}
        </div>
        {data.orders.map((o:any) => (
          <div key={o.id} style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap", padding:"8px 0", borderTop:"1px solid #333" }}>
            <Text>#{o.display_id} {o.name} — {o.city} — {o.phone} {o.phone_risk!=="ok" ? "⚠️ "+o.phone_risk : ""} — {o.total} د.م.</Text>
            <select value={o.stage} onChange={e => update(o.id, { stage: e.target.value })}>
              {data.stages.map((s:string) => <option key={s} value={s}>{STAGE_AR[s]}</option>)}
            </select>
            <Button size="small" variant="secondary" onClick={() => update(o.id, { call_attempts: o.call_attempts+1 })}>مكالمة +1 ({o.call_attempts})</Button>
            <a href={`https://wa.me/212${String(o.phone).replace(/^0/,"")}`} target="_blank" rel="noreferrer">واتساب</a>
          </div>
        ))}
        {!data.orders.length && <Text>حتى طلب ما كاين دابا.</Text>}
      </Container>
      <Container>
        <Heading>دفتر الفلوس — Versement</Heading>
        <Text>توصل وتخلص: {data.ledger.delivered_total} د.م. · التوصيل: {data.ledger.delivered_shipping} د.م. · الصافي: {data.ledger.net_after_shipping} د.م.</Text>
        <Text>فلوس في الطريق (تأكد/جاهز/تصيفط): {data.ledger.cash_to_collect} د.م.</Text>
      </Container>
      <Container>
        <Heading>المنتجات — العمولة والصور</Heading>
        {data.products.filter((p:any)=>p.photo_warning||p.commission_mad||p.supplier).slice(0,50).map((p:any) => (
          <Text key={p.id}>{p.title} — صور: {p.photos} {p.photo_warning?"⚠️ قل من 3":""} {p.commission_mad?`· عمولة ${p.commission_mad} د.م.`:""} {p.cost_mad?`· كلفة ${p.cost_mad}`:""} {p.supplier?`· ${p.supplier}`:""}</Text>
        ))}
      </Container>
      <Container>
        <Heading>سلال متروكة ({data.abandoned_carts.length})</Heading>
        {data.abandoned_carts.slice(0,30).map((c:any) => <Text key={c.id}>{c.email||c.phone||c.id} — {c.items} منتج — {new Date(c.created_at).toLocaleString()}</Text>)}
      </Container>
      <Container>
        <Heading>الإعدادات</Heading>
        {data.settings.zones.map((z:any) => <Text key={z.code}>{z.name}: {z.feeMad} د.م.</Text>)}
        <Text>توصيل مجاني فوق {data.settings.free_shipping_threshold_mad} د.م. · الولاء: نقطة/{data.settings.loyalty.earnMadPerPoint} د.م.، {data.settings.loyalty.pointsPer10Mad} نقطة = 10 د.م.</Text>
        <Text>{data.settings.promotions_note}</Text>
        <Text size="small">تبديل الأثمنة: src/lib/cod-config.ts + إعادة seed-cod-features.</Text>
      </Container>
    </div>
  )
}
export const config = defineRouteConfig({ label: "COD — الطلبات والفلوس" })
export default CodPage
