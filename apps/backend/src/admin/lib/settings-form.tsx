import { Container, Heading, Text, Button, Input, Badge } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { FullWidthStyle, fullRoot, responsiveGrid } from "./full-width"

const card: React.CSSProperties = { border:"1px solid rgba(128,128,128,.25)", borderRadius:14, padding:16, background:"rgba(128,128,128,.06)" }
const grid = responsiveGrid
type Lang = "ar"|"fr"|"en"
const useLang = (): Lang => {
  const [lang,setLang]=useState<Lang>(()=>((typeof localStorage!=="undefined"&&localStorage.getItem("cod_admin_lang")) as Lang)||"ar")
  useEffect(()=>{ const on=(e:any)=>{ if(["ar","fr","en"].includes(e.detail)) setLang(e.detail) }; window.addEventListener("lamsa-lang",on); return ()=>window.removeEventListener("lamsa-lang",on) },[])
  return lang
}
const ST: Record<Lang,any> = {
 ar:{loading:"كنحمّل…",storeTitle:"إعدادات الواجهة",storeSub:"هاد الإعدادات كتبان في المتجر مباشرة بعد الحفظ والتحديث، بلا كود.",annAr:"شريط الإعلان — عربية",annFr:"شريط الإعلان — فرنسية",ctaAr:"زر الإعلان — عربية",ctaFr:"زر الإعلان — فرنسية",wa:"رقم واتساب (بصيغة دولية)",nameAr:"اسم المتجر — عربية",nameFr:"اسم المتجر — لاتيني",freeOver:"توصيل مجاني فوق (د.م.)",seller:"معلومات البائع (للفاتورة)",sellerName:"اسم البائع / الشركة",sellerAddress:"عنوان البائع",sellerIce:"ICE",sellerRc:"RC",sellerTvaId:"رقم TVA",sellerTvaRate:"نسبة TVA % (0 = بلا TVA)",accent:"لون التمييز",live:"النشاط المباشر (طلبات/زوار)",hero3d:"واجهة 3D",langs:"اللغات في الواجهة: العربية + Français",save:"حفظ الإعدادات",pixTitle:"البيكسلات",pixSub:"دخل الـID هنا وحفظ: كيتفعّل في المتجر بلا كود وبلا إعادة تشغيل. الأحداث: PageView، ViewContent، AddToCart، InitiateCheckout، Purchase.",on:"مفعّل",off:"طافي",savePix:"حفظ وتفعيل البيكسلات",guide:(n:string)=>`كيفاش تجيب ${n} — خطوة بخطوة`},
 fr:{loading:"Chargement…",storeTitle:"Réglages vitrine",storeSub:"Ces réglages apparaissent dans le magasin après enregistrement et actualisation, sans code.",annAr:"Bandeau annonce — arabe",annFr:"Bandeau annonce — français",ctaAr:"Bouton annonce — arabe",ctaFr:"Bouton annonce — français",wa:"Numéro WhatsApp (international)",nameAr:"Nom du magasin — arabe",nameFr:"Nom du magasin — latin",freeOver:"Livraison gratuite dès (DH)",seller:"Vendeur (facture)",sellerName:"Nom du vendeur / société",sellerAddress:"Adresse du vendeur",sellerIce:"ICE",sellerRc:"RC",sellerTvaId:"N° TVA",sellerTvaRate:"Taux TVA % (0 = sans TVA)",accent:"Couleur accent",live:"Activité en direct (commandes/visiteurs)",hero3d:"Hero 3D",langs:"Langues vitrine : العربية + Français",save:"Enregistrer",pixTitle:"Pixels",pixSub:"Entrez l'ID et enregistrez : actif dans le magasin sans code ni redémarrage. Événements : PageView, ViewContent, AddToCart, InitiateCheckout, Purchase.",on:"Actif",off:"Inactif",savePix:"Enregistrer et activer",guide:(n:string)=>`Obtenir ${n} — étape par étape`},
 en:{loading:"Loading…",storeTitle:"Storefront settings",storeSub:"These settings show in the store after saving and refreshing, no code.",annAr:"Announcement bar — Arabic",annFr:"Announcement bar — French",ctaAr:"Announcement button — Arabic",ctaFr:"Announcement button — French",wa:"WhatsApp number (international)",nameAr:"Store name — Arabic",nameFr:"Store name — Latin",freeOver:"Free shipping over (MAD)",seller:"Seller (invoice)",sellerName:"Seller / company name",sellerAddress:"Seller address",sellerIce:"ICE",sellerRc:"RC",sellerTvaId:"VAT number",sellerTvaRate:"VAT rate % (0 = no VAT)",accent:"Accent colour",live:"Live activity (orders/visitors)",hero3d:"3D hero",langs:"Storefront languages: العربية + Français",save:"Save settings",pixTitle:"Pixels",pixSub:"Enter the ID and save: active in the store with no code or restart. Events: PageView, ViewContent, AddToCart, InitiateCheckout, Purchase.",on:"Active",off:"Off",savePix:"Save & activate pixels",guide:(n:string)=>`How to get ${n} — step by step`},
}
const Hero = ({title,sub}:{title:string,sub:string}) => (
  <div className="lamsa-hero" style={{borderRadius:20,padding:"26px 28px",color:"#f5f5f0",background:"radial-gradient(600px 220px at 85% -40px, rgba(204,255,0,.28), transparent 60%), linear-gradient(135deg,#101014,#1b1b22 60%,#141a08)",border:"1px solid rgba(204,255,0,.35)",boxShadow:"0 18px 44px rgba(0,0,0,.35)"}}>
    <div style={{letterSpacing:3,fontSize:11,fontWeight:800,color:"#ccff00"}}>LAMSA · COD</div>
    <div className="lamsa-hero-title" style={{fontSize:30,fontWeight:900,lineHeight:1.25,marginTop:6}}>{title}</div>
    <div style={{opacity:.78,marginTop:4,fontSize:14}}>{sub}</div>
  </div>
)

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
  const lang = useLang(); const t = ST[lang]; const dir = lang==="ar"?"rtl":"ltr"
  const { s, setS, msg, save } = useSettings()
  if (!s) return <Container dir={dir}><Text>{t.loading}</Text></Container>
  const set = (k:string,v:any)=>setS({...s,[k]:v})
  return (
    <div dir={dir} className="lamsa-full" style={fullRoot}><FullWidthStyle />
      <Hero title={t.storeTitle} sub={t.storeSub} />
      <Container>
        <div style={{...grid(300),marginTop:16}}>
          <Field label={t.annAr} value={s.announcement_ar} onChange={(v:any)=>set("announcement_ar",v)} />
          <Field label={t.annFr} dir="ltr" value={s.announcement_fr} onChange={(v:any)=>set("announcement_fr",v)} />
          <Field label={t.ctaAr} value={s.announcement_cta_ar} onChange={(v:any)=>set("announcement_cta_ar",v)} />
          <Field label={t.ctaFr} dir="ltr" value={s.announcement_cta_fr} onChange={(v:any)=>set("announcement_cta_fr",v)} />
          <Field label={t.wa} dir="ltr" placeholder="212664880065" value={s.whatsapp} onChange={(v:any)=>set("whatsapp",v)} />
          <Field label={t.nameAr} value={s.store_name_ar} onChange={(v:any)=>set("store_name_ar",v)} />
          <Field label={t.nameFr} dir="ltr" value={s.store_name_fr} onChange={(v:any)=>set("store_name_fr",v)} />
          <Field label={t.freeOver} dir="ltr" value={s.free_shipping_threshold_mad} onChange={(v:any)=>set("free_shipping_threshold_mad",Number(v)||0)} />
          <Field label={t.accent} dir="ltr" placeholder="#ccff00" value={s.accent_color} onChange={(v:any)=>set("accent_color",v)} />
          <Field label={t.sellerName} value={s.seller_name} onChange={(v:any)=>set("seller_name",v)} />
          <Field label={t.sellerAddress} value={s.seller_address} onChange={(v:any)=>set("seller_address",v)} />
          <Field label={t.sellerIce} dir="ltr" value={s.seller_ice} onChange={(v:any)=>set("seller_ice",v)} />
          <Field label={t.sellerRc} dir="ltr" value={s.seller_rc} onChange={(v:any)=>set("seller_rc",v)} />
          <Field label={t.sellerTvaId} dir="ltr" value={s.seller_tva_id} onChange={(v:any)=>set("seller_tva_id",v)} />
          <Field label={t.sellerTvaRate} dir="ltr" value={s.seller_tva_rate} onChange={(v:any)=>set("seller_tva_rate",Number(v)||0)} />
        </div>
        <div style={{display:"flex",gap:16,flexWrap:"wrap",marginTop:16}}>
          <label style={{display:"flex",gap:8,cursor:"pointer"}}><input type="checkbox" checked={!!s.show_live_activity} onChange={e=>set("show_live_activity",e.target.checked)} /> {t.live}</label>
          <label style={{display:"flex",gap:8,cursor:"pointer"}}><input type="checkbox" checked={!!s.show_hero_3d} onChange={e=>set("show_hero_3d",e.target.checked)} /> {t.hero3d}</label>
          <Text size="small">{t.langs}</Text>
        </div>
        <div style={{display:"flex",gap:10,alignItems:"center",marginTop:18}}>
          <Button onClick={save} style={{background:"#ccff00",color:"#111",fontWeight:800}}>{t.save}</Button>
          {!!msg && <Text size="small">{msg}</Text>}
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
  const lang = useLang(); const t = ST[lang]; const dir = lang==="ar"?"rtl":"ltr"
  const { s, setS, msg, save } = useSettings()
  if (!s) return <Container dir={dir}><Text>{t.loading}</Text></Container>
  const set = (k:string,v:any)=>setS({...s,[k]:v})
  return (
    <div dir={dir} className="lamsa-full" style={fullRoot}><FullWidthStyle />
      <Hero title={t.pixTitle} sub={t.pixSub} />
      <Container>
        <div style={{...grid(300),marginTop:16}}>
          {GUIDES.map(g=>(
            <div key={g.key} style={{...card,borderTop:`4px solid ${g.color}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <strong>{g.name}</strong>
                <Badge color={s[g.key]?"green":"grey"}>{s[g.key]?t.on:t.off}</Badge>
              </div>
              <div style={{marginTop:10}}><Input dir="ltr" placeholder={g.ph} value={s[g.key]??""} onChange={(e:any)=>set(g.key,e.target.value.trim())} /></div>
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:10,alignItems:"center",marginTop:18}}>
          <Button onClick={save} style={{background:"#ccff00",color:"#111",fontWeight:800}}>{t.savePix}</Button>
          {!!msg && <Text size="small">{msg}</Text>}
        </div>
      </Container>
      {GUIDES.map(g=>(
        <Container key={g.key}>
          <Heading level="h2">{t.guide(g.name)}</Heading>
          <ol style={{marginTop:12,display:"grid",gap:8,paddingInlineStart:22}}>
            {g.steps.map((st,i)=>(<li key={i}><Text size="small">{st}</Text></li>))}
          </ol>
        </Container>
      ))}
    </div>
  )
}

// One Settings entry (Simo 2026-12-21): storefront + pixels + Medusa settings
// merged as tabs, keeping every differing option.
const MEDUSA_SETTINGS: Record<Lang, [string, string][]> = {
  ar: [["المتجر","/app/settings/store"],["المناطق والعملات","/app/settings/regions"],["الضرائب","/app/settings/tax-regions"],["المخازن والمواقع","/app/settings/locations"],["قنوات البيع","/app/settings/sales-channels"],["المستخدمون","/app/settings/users"],["مفاتيح API","/app/settings/publishable-api-keys"],["أنواع المنتجات","/app/settings/product-types"],["وسوم المنتجات","/app/settings/product-tags"],["أسباب الإرجاع","/app/settings/return-reasons"],["الملف الشخصي","/app/settings/profile"]],
  fr: [["Magasin","/app/settings/store"],["Régions et devises","/app/settings/regions"],["Taxes","/app/settings/tax-regions"],["Emplacements","/app/settings/locations"],["Canaux de vente","/app/settings/sales-channels"],["Utilisateurs","/app/settings/users"],["Clés API","/app/settings/publishable-api-keys"],["Types de produits","/app/settings/product-types"],["Étiquettes produits","/app/settings/product-tags"],["Motifs de retour","/app/settings/return-reasons"],["Profil","/app/settings/profile"]],
  en: [["Store","/app/settings/store"],["Regions & currencies","/app/settings/regions"],["Taxes","/app/settings/tax-regions"],["Locations","/app/settings/locations"],["Sales channels","/app/settings/sales-channels"],["Users","/app/settings/users"],["API keys","/app/settings/publishable-api-keys"],["Product types","/app/settings/product-types"],["Product tags","/app/settings/product-tags"],["Return reasons","/app/settings/return-reasons"],["Profile","/app/settings/profile"]],
}
export const SettingsHub = () => {
  const lang = useLang(); const dir = lang==="ar"?"rtl":"ltr"
  const [tab, setTab] = useState("store")
  const tabs: [string,string][] = lang==="ar" ? [["store","إعدادات الواجهة"],["pixels","البيكسلات"],["medusa","إعدادات Medusa"]]
    : lang==="fr" ? [["store","Réglages vitrine"],["pixels","Pixels"],["medusa","Réglages Medusa"]]
    : [["store","Storefront"],["pixels","Pixels"],["medusa","Medusa settings"]]
  return (
    <div dir={dir} className="lamsa-full" style={fullRoot}><FullWidthStyle />
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {tabs.map(([id,label])=>(
          <button key={id} onClick={()=>setTab(id)} style={{cursor:"pointer",borderRadius:999,padding:"8px 16px",fontWeight:800,
            border:"1px solid rgba(128,128,128,.4)",background:tab===id?"#ccff00":"transparent",color:tab===id?"#111":"inherit"}}>{label}</button>
        ))}
      </div>
      {tab==="store" && <StoreSettingsPage />}
      {tab==="pixels" && <PixelsPage />}
      {tab==="medusa" && (
        <Container>
          <div style={{...grid(240),marginTop:8}}>
            {MEDUSA_SETTINGS[lang].map(([label,href])=>(
              <a key={href} href={href} style={{textDecoration:"none",color:"inherit"}}>
                <div style={card}><strong>{label}</strong><Text size="small">{href}</Text></div>
              </a>
            ))}
          </div>
        </Container>
      )}
    </div>
  )
}
