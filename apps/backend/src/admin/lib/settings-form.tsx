import { Container, Heading, Text, Button, Input, Badge } from "@medusajs/ui"
import { useEffect, useState } from "react"

const card: React.CSSProperties = { border:"1px solid rgba(128,128,128,.25)", borderRadius:14, padding:16, background:"rgba(128,128,128,.06)" }
const grid = (min:number): React.CSSProperties => ({ display:"grid", gap:12, gridTemplateColumns:`repeat(auto-fit,minmax(${min}px,1fr))` })

export const useSettings = () => {
  const [s, setS] = useState<any>(null); const [msg, setMsg] = useState("")
  useEffect(() => { fetch("/admin/store-settings",{credentials:"include"}).then(r=>r.json()).then(d=>setS(d.settings)).catch(e=>setMsg(String(e))) },[])
  const save = async () => {
    const r = await fetch("/admin/store-settings",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify(s)})
    setMsg(r.ok ? "✅ تسجلات الإعدادات — حدّث المتجر وغادي تبان" : `❌ HTTP ${r.status}`)
  }
  return { s, setS, msg, save }
}
const Field = ({label,value,onChange,placeholder,dir}:any) => (
  <div style={card}><Text size="small" weight="plus">{label}</Text>
    <div style={{marginTop:8}}><Input dir={dir||"rtl"} value={value??""} placeholder={placeholder} onChange={(e:any)=>onChange(e.target.value)} /></div></div>
)

export const StoreSettingsPage = () => {
  const { s, setS, msg, save } = useSettings()
  if (!s) return <Container dir="rtl"><Text>كنحمّل الإعدادات…</Text></Container>
  const set = (k:string,v:any)=>setS({...s,[k]:v})
  return (
    <div dir="rtl" style={{display:"grid",gap:16,maxWidth:1100,margin:"0 auto"}}>
      <Container>
        <Heading>🎨 إعدادات الواجهة — Front</Heading>
        <Text size="small">هاد الإعدادات كتبان في المتجر مباشرة بعد الحفظ والتحديث، بلا كود.</Text>
        <div style={{...grid(300),marginTop:16}}>
          <Field label="شريط الإعلان — عربية" value={s.announcement_ar} onChange={(v:any)=>set("announcement_ar",v)} />
          <Field label="شريط الإعلان — فرنسية" dir="ltr" value={s.announcement_fr} onChange={(v:any)=>set("announcement_fr",v)} />
          <Field label="زر الإعلان — عربية" value={s.announcement_cta_ar} onChange={(v:any)=>set("announcement_cta_ar",v)} />
          <Field label="زر الإعلان — فرنسية" dir="ltr" value={s.announcement_cta_fr} onChange={(v:any)=>set("announcement_cta_fr",v)} />
          <Field label="رقم واتساب (بصيغة دولية)" dir="ltr" placeholder="212664880065" value={s.whatsapp} onChange={(v:any)=>set("whatsapp",v)} />
          <Field label="اسم المتجر — عربية" value={s.store_name_ar} onChange={(v:any)=>set("store_name_ar",v)} />
          <Field label="اسم المتجر — لاتيني" dir="ltr" value={s.store_name_fr} onChange={(v:any)=>set("store_name_fr",v)} />
          <Field label="توصيل مجاني فوق (د.م.)" dir="ltr" value={s.free_shipping_threshold_mad} onChange={(v:any)=>set("free_shipping_threshold_mad",Number(v)||0)} />
          <Field label="لون التمييز" dir="ltr" placeholder="#ccff00" value={s.accent_color} onChange={(v:any)=>set("accent_color",v)} />
        </div>
        <div style={{display:"flex",gap:16,flexWrap:"wrap",marginTop:16}}>
          <label style={{display:"flex",gap:8,cursor:"pointer"}}><input type="checkbox" checked={!!s.show_live_activity} onChange={e=>set("show_live_activity",e.target.checked)} /> نشاط مباشر (طلبات/زوار)</label>
          <label style={{display:"flex",gap:8,cursor:"pointer"}}><input type="checkbox" checked={!!s.show_hero_3d} onChange={e=>set("show_hero_3d",e.target.checked)} /> واجهة 3D</label>
          <Text size="small">اللغات في الواجهة: <strong>العربية + Français</strong> (الإنجليزية محيّدة من الهيدر)</Text>
        </div>
        <div style={{display:"flex",gap:10,alignItems:"center",marginTop:18}}>
          <Button onClick={save} style={{background:"#ccff00",color:"#111",fontWeight:800}}>حفظ الإعدادات</Button>
          {!!msg && <Text size="small">{msg}</Text>}
        </div>
      </Container>
      <Container>
        <Heading level="h2">روابط سريعة</Heading>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}>
          {[["/app/cod","📊 لوحة COD"],["/app/pixels","🎯 البيكسلات"],["/app/products","المنتجات"],["/app/orders","الطلبات"]].map(([h,l])=>(
            <a key={h} href={h} style={{border:"1px solid rgba(128,128,128,.4)",borderRadius:999,padding:"7px 14px",fontWeight:700,textDecoration:"none",color:"inherit"}}>{l}</a>))}
        </div>
      </Container>
    </div>
  )
}

const GUIDES = [
  { key:"meta_pixel_id", name:"فيسبوك / Meta Pixel", ph:"123456789012345", color:"#1877f2",
    steps:["افتح Meta Events Manager (business.facebook.com/events_manager)","اختار Data sources ← Connect data ← Web ← Meta Pixel","سمّي البيكسل (مثال: LAMSA) وكمل الإنشاء","انسخ Pixel ID — رقم طويل تحت اسم البيكسل","لصقو هنا وحفظ، من بعد حدّث المتجر","للتحقق: Events Manager ← Test events، تصفح المتجر وغادي يبان PageView"] },
  { key:"google_tag_id", name:"غوغل — GA4 / Google Ads", ph:"G-XXXXXXX أو AW-XXXXXXX", color:"#ea4335",
    steps:["افتح Google Analytics (analytics.google.com) وأنشئ Property باسم LAMSA","Admin ← Data streams ← Add stream ← Web، دخل رابط المتجر","انسخ Measurement ID اللي كيبدا بـ G-","إلا بغيتي Google Ads: Tools ← Conversions ← انسخ AW- ID","لصقو هنا وحفظ، من بعد حدّث المتجر","للتحقق: GA4 ← Reports ← Realtime، تصفح المتجر وغادي تبان زيارتك"] },
  { key:"tiktok_pixel_id", name:"تيك توك Pixel", ph:"CXXXXXXXXXXXXXXXXXXX", color:"#000",
    steps:["افتح TikTok Ads Manager (ads.tiktok.com)","Tools ← Events ← Web Events ← Set up web events","اختار TikTok Pixel وسمّيه LAMSA","انسخ Pixel ID من صفحة البيكسل","لصقو هنا وحفظ، من بعد حدّث المتجر","للتحقق: Events ← البيكسل ← Test events، تصفح المتجر"] },
]

export const PixelsPage = () => {
  const { s, setS, msg, save } = useSettings()
  if (!s) return <Container dir="rtl"><Text>كنحمّل البيكسلات…</Text></Container>
  const set = (k:string,v:any)=>setS({...s,[k]:v})
  return (
    <div dir="rtl" style={{display:"grid",gap:16,maxWidth:1100,margin:"0 auto"}}>
      <Container>
        <Heading>🎯 البيكسلات — فيسبوك، غوغل، تيك توك</Heading>
        <Text size="small">دخل الـID هنا وحفظ: كيتفعّل في المتجر بلا كود وبلا إعادة تشغيل. الأحداث الجاهزة: PageView، ViewContent، AddToCart، InitiateCheckout، Purchase بالمبلغ ورقم الطلب.</Text>
        <div style={{...grid(300),marginTop:16}}>
          {GUIDES.map(g=>(
            <div key={g.key} style={{...card,borderTop:`4px solid ${g.color}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <strong>{g.name}</strong>
                <Badge color={s[g.key]?"green":"grey"}>{s[g.key]?"مفعّل":"طافي"}</Badge>
              </div>
              <div style={{marginTop:10}}><Input dir="ltr" placeholder={g.ph} value={s[g.key]??""} onChange={(e:any)=>set(g.key,e.target.value.trim())} /></div>
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:10,alignItems:"center",marginTop:18}}>
          <Button onClick={save} style={{background:"#ccff00",color:"#111",fontWeight:800}}>حفظ وتفعيل البيكسلات</Button>
          {!!msg && <Text size="small">{msg}</Text>}
        </div>
      </Container>
      {GUIDES.map(g=>(
        <Container key={g.key}>
          <Heading level="h2">كيفاش تجيب {g.name} — خطوة بخطوة</Heading>
          <ol style={{marginTop:12,display:"grid",gap:8,paddingInlineStart:22}}>
            {g.steps.map((st,i)=>(<li key={i}><Text size="small">{st}</Text></li>))}
          </ol>
        </Container>
      ))}
    </div>
  )
}
