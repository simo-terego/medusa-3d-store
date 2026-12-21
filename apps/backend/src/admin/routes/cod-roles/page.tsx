import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Users } from "@medusajs/icons"
import { Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { FullWidthStyle, fullRoot } from "../../lib/full-width"

type Lang = "ar" | "fr" | "en"
const MODULES = ["dashboard","orders","pos","alerts","profits","ops","products_stock","customers","analytics","sync","store_settings","pixels","roles","medusa_products","inventory","medusa_customers","promotions","price_lists","settings"]
const MOD: Record<Lang, Record<string,string>> = {
  ar: { dashboard:"لوحة القيادة", orders:"الطلبات", pos:"نقطة البيع POS", alerts:"التنبيهات والتذكير", profits:"أرباح الأفيلييت", ops:"العمليات والفلوس", products_stock:"المنتجات والستوك", customers:"الزبناء والإرجاع", analytics:"التحليلات", sync:"مزامنة المنصات", store_settings:"إعدادات الواجهة", pixels:"البيكسلات", roles:"الأدوار والصلاحيات", medusa_products:"منتجات Medusa", inventory:"المخزون", medusa_customers:"عملاء Medusa", promotions:"العروض الترويجية", price_lists:"قوائم الأسعار", settings:"الإعدادات" },
  fr: { dashboard:"Tableau de bord", orders:"Commandes", pos:"Point de vente POS", alerts:"Alertes et rappels", profits:"Gains affiliation", ops:"Opérations et caisse", products_stock:"Produits et stock", customers:"Clients et retours", analytics:"Analyses", sync:"Synchro plateformes", store_settings:"Réglages vitrine", pixels:"Pixels", roles:"Rôles et permissions", medusa_products:"Produits Medusa", inventory:"Inventaire", medusa_customers:"Clients Medusa", promotions:"Promotions", price_lists:"Listes de prix", settings:"Réglages" },
  en: { dashboard:"Dashboard", orders:"Orders", pos:"Point of Sale POS", alerts:"Alerts & reminders", profits:"Affiliate profit", ops:"Operations & cash", products_stock:"Products & stock", customers:"Customers & returns", analytics:"Analytics", sync:"Platform sync", store_settings:"Storefront settings", pixels:"Pixels", roles:"Roles & permissions", medusa_products:"Medusa products", inventory:"Inventory", medusa_customers:"Medusa customers", promotions:"Promotions", price_lists:"Price lists", settings:"Settings" },
}
const T: Record<Lang, any> = {
  ar: { title:"الأدوار والصلاحيات", sub:"بحال Bagisto: صاوب دور، اختار لكل مودول شنو يقدر يدير، وعيّن الدور للمستخدم.", live:"مباشر", roles:"الأدوار", newRole:"دور جديد", name:"اسم الدور", save:"حفظ الدور", del:"حذف", all:"الكل", none:"حتى واحد", levels:["لا وصول","قراءة فقط","قراءة وكتابة","قراءة وكتابة وتعديل/حذف"], users:"تعيين الأدوار للمستخدمين", full:"وصول كامل (المالك)", noRole:"بلا دور — وصول كامل", preset:"جاهز", loading:"كنحمّل الأدوار…", err:"وقع مشكل", saved:"تحفظ", module:"المودول" },
  fr: { title:"Rôles et permissions", sub:"Comme Bagisto : créez un rôle, choisissez par module, assignez-le à un utilisateur.", live:"En direct", roles:"Rôles", newRole:"Nouveau rôle", name:"Nom du rôle", save:"Enregistrer", del:"Supprimer", all:"Tout", none:"Aucun", levels:["Aucun accès","Lecture seule","Lecture + écriture","Lecture + écriture + édition/suppression"], users:"Assigner aux utilisateurs", full:"Accès complet (propriétaire)", noRole:"Sans rôle — accès complet", preset:"Préréglé", loading:"Chargement…", err:"Un problème est survenu", saved:"Enregistré", module:"Module" },
  en: { title:"Roles & permissions", sub:"Bagisto-style: create a role, pick per module what it can do, assign it to a user.", live:"Live", roles:"Roles", newRole:"New role", name:"Role name", save:"Save role", del:"Delete", all:"All", none:"None", levels:["No access","Read only","Read + write","Read + write + edit/delete"], users:"Assign roles to users", full:"Full access (owner)", noRole:"No role — full access", preset:"Preset", loading:"Loading roles…", err:"Something went wrong", saved:"Saved", module:"Module" },
}
const btn = (volt = false): React.CSSProperties => ({ cursor:"pointer", borderRadius:10, padding:"8px 13px", fontWeight:800, border:"1px solid rgba(128,128,128,.4)", background: volt ? "#ccff00" : "rgba(128,128,128,.12)", color: volt ? "#111" : "inherit" })
const inp: React.CSSProperties = { padding:"9px 11px", borderRadius:10, border:"1px solid rgba(128,128,128,.4)", background:"rgba(0,0,0,.25)", color:"inherit" }

const Page = () => {
  const [lang, setLang] = useState<Lang>("ar"); const [data, setData] = useState<any>(null); const [error, setError] = useState("")
  const [sel, setSel] = useState<any>(null); const [name, setName] = useState(""); const [perms, setPerms] = useState<Record<string,number>>({})
  const [msg, setMsg] = useState("")
  const t = T[lang]
  const load = () => fetch("/admin/roles", { credentials:"include" }).then(async (r) => { if (!r.ok) throw new Error(r.status); return r.json() }).then(setData).catch((e) => setError(String(e.message || e)))
  useEffect(() => {
    try { const s = localStorage.getItem("cod_admin_lang"); if (s === "ar" || s === "fr" || s === "en") setLang(s) } catch {}
    const on = (e: any) => e.detail && setLang(e.detail); window.addEventListener("lamsa-lang", on); load()
    return () => window.removeEventListener("lamsa-lang", on)
  }, [])
  const edit = (r: any) => { setSel(r); setName(r?.name || ""); setPerms({ ...Object.fromEntries(MODULES.map((m) => [m, 0])), ...(r?.perms || {}) }) }
  useEffect(() => { if (data?.roles?.length && !sel) edit(data.roles[0]) }, [data])
  const post = async (body: any) => {
    const r = await fetch("/admin/roles", { method:"POST", credentials:"include", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(body) })
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.message || r.status); setMsg(t.saved); await load(); return d
  }
  if (!data && !error) return <div className="lamsa-full" style={fullRoot}><FullWidthStyle /><Container><Text>{t.loading}</Text></Container></div>
  return (
    <div className="lamsa-full" style={fullRoot}><FullWidthStyle />
      <Container className="lamsa-hero" style={{ background:"linear-gradient(135deg,rgba(204,255,0,.16),rgba(128,128,128,.05) 55%)", border:"1px solid rgba(204,255,0,.35)", borderRadius:18 }}>
        <div style={{ display:"flex", justifyContent:"space-between", gap:12, flexWrap:"wrap", alignItems:"center" }}>
          <div><Text size="small" style={{ letterSpacing:2, color:"#ccff00", fontWeight:800 }}>LAMSA · ACL</Text>
            <Heading level="h1" className="lamsa-hero-title">{t.title}</Heading><Text>{t.sub}</Text></div>
          <span style={{ ...btn(true), cursor:"default" }}>● {t.live}</span>
        </div>
      </Container>
      {(error || msg) && <Container><Text style={{ color: error ? "#f87171" : "#ccff00", fontWeight:700 }}>{error ? `${t.err}: ${error}` : msg}</Text></Container>}
      <div style={{ display:"grid", gap:14, gridTemplateColumns:"repeat(auto-fit,minmax(min(430px,100%),1fr))", alignItems:"start" }}>
        <Container>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:8, flexWrap:"wrap" }}>
            <Heading level="h2">{t.roles}</Heading>
            <button style={btn(true)} onClick={() => edit(null)}>{t.newRole}</button>
          </div>
          {(data?.roles || []).map((r: any) => (
            <div key={r.id} style={{ display:"flex", justifyContent:"space-between", gap:8, padding:"10px 0", borderBottom:"1px solid rgba(128,128,128,.18)", flexWrap:"wrap" }}>
              <span><b>{r.name}</b>{r.preset ? ` · ${t.preset}` : ""} · {MODULES.filter((m) => (r.perms?.[m] ?? 0) > 0).length}/{MODULES.length}</span>
              <span style={{ display:"flex", gap:6 }}>
                <button style={btn(sel?.id === r.id)} onClick={() => edit(r)}>✎</button>
                <button style={btn()} onClick={async () => { if (confirm(`${t.del} ${r.name}?`)) { await post({ action:"delete_role", id:r.id }).catch((e) => setError(e.message)); setSel(null) } }}>{t.del}</button>
              </span>
            </div>))}
          <Heading level="h2" style={{ marginTop:18 }}>{t.users}</Heading>
          {(data?.users || []).map((u: any) => (
            <div key={u.id} style={{ display:"flex", justifyContent:"space-between", gap:8, padding:"9px 0", borderBottom:"1px solid rgba(128,128,128,.18)", flexWrap:"wrap", alignItems:"center" }}>
              <span><b>{u.name || u.email}</b><br /><small>{u.email}</small></span>
              {u.super ? <b style={{ color:"#ccff00" }}>{t.full}</b> :
                <select style={inp} value={u.role_id || ""} onChange={(e) => post({ action:"assign", email:u.email, role_id:e.target.value || null }).catch((err) => setError(err.message))}>
                  <option value="">{t.noRole}</option>
                  {(data.roles || []).map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>}
            </div>))}
        </Container>
        <Container>
          <input style={{ ...inp, width:"100%", fontSize:17, fontWeight:800 }} placeholder={t.name} value={name} onChange={(e) => setName(e.target.value)} />
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", margin:"12px 0" }}>
            <button style={btn()} onClick={() => setPerms(Object.fromEntries(MODULES.map((m) => [m, 3])))}>{t.all} · {t.levels[3]}</button>
            <button style={btn()} onClick={() => setPerms(Object.fromEntries(MODULES.map((m) => [m, 1])))}>{t.all} · {t.levels[1]}</button>
            <button style={btn()} onClick={() => setPerms(Object.fromEntries(MODULES.map((m) => [m, 0])))}>{t.none}</button>
          </div>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
              <thead><tr><th style={{ textAlign:"start", padding:8 }}>{t.module}</th>{t.levels.map((l: string) => <th key={l} style={{ padding:8 }}>{l}</th>)}</tr></thead>
              <tbody>{MODULES.map((m) => (
                <tr key={m} style={{ borderTop:"1px solid rgba(128,128,128,.18)" }}>
                  <td style={{ padding:8, fontWeight:700 }}>{MOD[lang][m]}</td>
                  {[0,1,2,3].map((lv) => <td key={lv} style={{ padding:8, textAlign:"center" }}>
                    <input type="radio" name={`perm-${m}`} checked={(perms[m] ?? 0) === lv} onChange={() => setPerms({ ...perms, [m]: lv })} style={{ width:18, height:18, accentColor:"#ccff00" }} />
                  </td>)}
                </tr>))}</tbody>
            </table>
          </div>
          <button style={{ ...btn(true), width:"100%", marginTop:14, fontSize:16 }} disabled={!name.trim()}
            onClick={async () => { const d = await post({ action:"save_role", id:sel?.id, name, perms }).catch((e) => setError(e.message)); if (d && !sel) setSel(null) }}>{t.save}</button>
        </Container>
      </div>
    </div>
  )
}
export const config = defineRouteConfig({ icon: Users, label: "lamsaMenu.roles", rank: 13, translationNs: "translation" })
export default Page
