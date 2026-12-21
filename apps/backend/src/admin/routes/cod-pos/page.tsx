import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ShoppingCart } from "@medusajs/icons"
import { Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { FullWidthStyle, fullRoot } from "../../lib/full-width"
import { printOrderDoc } from "../../lib/print-docs"

type Lang = "ar" | "fr" | "en"
const T: Record<Lang, any> = {
  ar: { title: "نقطة البيع POS", sub: "بيع في المحل: منتجات، سلة، دفع، فاتورة ووردية كاشير — كلشي مباشر.", live: "مباشر", search: "قلّب بالاسم، SKU ولا الباركود…", all: "الكل", cart: "السلة", empty: "السلة خاوية — كليكي على منتج", subtotal: "المجموع", cartDisc: "خصم السلة %", total: "المجموع النهائي", customer: "الزبون (اختياري)", name: "الاسم", phone: "الهاتف", city: "المدينة", notes: "ملاحظة", cash: "نقداً", cod: "عند الاستلام", card: "بطاقة (مسجلة)", received: "المبلغ المستلم", change: "الصرف", checkout: "أكّد البيع", hold: "علّق السلة", held: "سلال معلقة", resume: "كمّل", clear: "فرّغ", lineDisc: "خصم", shift: "وردية الكاشير", openShift: "افتح الوردية", startCash: "النقد في البداية", cashier: "الكاشير", closeShift: "سد الوردية", counted: "النقد المحسوب", expected: "المتوقع في الصندوق", diff: "الفرق", salesToday: "مبيعات POS اليوم", history: "آخر مبيعات POS", refund: "إرجاع/استرجاع", receipt: "الفاتورة", print: "اطبع البون", facture: "الفاتورة", label: "الملصق", waReceipt: "فاتورة واتساب", thanks: "شكراً على ثقتكم — لمسة", order: "طلب", noShift: "ما كاينة وردية مفتوحة", openSince: "مفتوحة من", sales: "بيع", stock: "ستوك", loading: "كنحمّل POS…", err: "وقع مشكل", done: "تم البيع", pickSize: "ختار المقاس", added: "تزاد للسلة ✓", undo: "تراجع", needSize: "ختار المقاس أولاً قبل تأكيد البيع", chooseInCart: "ختار المقاس في السلة", needReceived: "المبلغ المستلم قل من المجموع — تأكد من الكاش" },
  fr: { title: "Point de vente POS", sub: "Vente en boutique : produits, panier, paiement, reçu et session caisse — en direct.", live: "En direct", search: "Rechercher nom, SKU ou code-barres…", all: "Tout", cart: "Panier", empty: "Panier vide — cliquez un produit", subtotal: "Sous-total", cartDisc: "Remise panier %", total: "Total", customer: "Client (optionnel)", name: "Nom", phone: "Téléphone", city: "Ville", notes: "Note", cash: "Espèces", cod: "À la livraison", card: "Carte (enregistrée)", received: "Montant reçu", change: "Monnaie", checkout: "Valider la vente", hold: "Mettre en attente", held: "Paniers en attente", resume: "Reprendre", clear: "Vider", lineDisc: "Remise", shift: "Session caisse", openShift: "Ouvrir la session", startCash: "Fonds de caisse", cashier: "Caissier", closeShift: "Fermer la session", counted: "Espèces comptées", expected: "Attendu en caisse", diff: "Écart", salesToday: "Ventes POS du jour", history: "Dernières ventes POS", refund: "Retour/remboursement", receipt: "Reçu", print: "Imprimer le bon", facture: "Facture", label: "Étiquette", waReceipt: "Reçu WhatsApp", thanks: "Merci de votre confiance — LAMSA", order: "Commande", noShift: "Aucune session ouverte", openSince: "Ouverte depuis", sales: "vente(s)", stock: "Stock", loading: "Chargement POS…", err: "Un problème est survenu", done: "Vente terminée", pickSize: "Choisir la taille", added: "Ajouté au panier ✓", undo: "Annuler", needSize: "Choisissez la taille avant de valider", chooseInCart: "Choisir la taille dans le panier", needReceived: "Montant reçu inférieur au total — vérifiez les espèces" },
  en: { title: "Point of Sale POS", sub: "In-store selling: products, cart, payment, receipt and cashier shift — live.", live: "Live", search: "Search name, SKU or barcode…", all: "All", cart: "Cart", empty: "Cart is empty — tap a product", subtotal: "Subtotal", cartDisc: "Cart discount %", total: "Total", customer: "Customer (optional)", name: "Name", phone: "Phone", city: "City", notes: "Note", cash: "Cash", cod: "Cash on delivery", card: "Card (recorded)", received: "Amount received", change: "Change", checkout: "Complete sale", hold: "Hold cart", held: "Held carts", resume: "Resume", clear: "Clear", lineDisc: "Discount", shift: "Cashier shift", openShift: "Open shift", startCash: "Starting cash", cashier: "Cashier", closeShift: "Close shift", counted: "Counted cash", expected: "Expected in drawer", diff: "Difference", salesToday: "POS sales today", history: "Recent POS sales", refund: "Return/refund", receipt: "Receipt", print: "Print receipt", facture: "Invoice", label: "Label", waReceipt: "WhatsApp receipt", thanks: "Thanks for trusting LAMSA", order: "Order", noShift: "No open shift", openSince: "Open since", sales: "sale(s)", stock: "Stock", loading: "Loading POS…", err: "Something went wrong", done: "Sale complete", pickSize: "Pick size", added: "Added to cart ✓", undo: "Undo", needSize: "Pick a size before completing the sale", chooseInCart: "Pick size in cart", needReceived: "Received amount is less than the total — check the cash" },
}
let CUR = "د.م."
const money = (n: any) => `${Number(n || 0).toLocaleString("fr-MA", { maximumFractionDigits: 2 })} ${CUR}`
const card: React.CSSProperties = { border: "1px solid rgba(128,128,128,.25)", borderRadius: 14, padding: 14, background: "rgba(128,128,128,.06)" }
const inp: React.CSSProperties = { width: "100%", padding: "9px 11px", borderRadius: 10, border: "1px solid rgba(128,128,128,.4)", background: "rgba(128,128,128,.12)", color: "inherit" }
const btn = (volt = false): React.CSSProperties => ({ cursor: "pointer", borderRadius: 10, padding: "9px 14px", fontWeight: 800, border: "1px solid rgba(128,128,128,.4)", background: volt ? "#ccff00" : "rgba(128,128,128,.12)", color: volt ? "#111" : "inherit" })

const Page = () => {
  const [lang, setLang] = useState<Lang>("ar")
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState("")
  const [q, setQ] = useState(""); const [cat, setCat] = useState("")
  const [cart, setCart] = useState<any[]>([])
  const [held, setHeld] = useState<any[]>(() => { try { return JSON.parse(localStorage.getItem("lamsa_pos_held") || "[]") } catch { return [] } })
  const [cust, setCust] = useState({ name: "", phone: "", city: "" }); const [notes, setNotes] = useState("")
  const [payment, setPayment] = useState("cash"); const [received, setReceived] = useState("")
  const [discPct, setDiscPct] = useState(0); const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<any>(null)
  const [perm, setPerm] = useState(3)
  const [toast, setToast] = useState<any>(null)
  const [pulse, setPulse] = useState(0)
  const [startCash, setStartCash] = useState(""); const [cashier, setCashier] = useState(""); const [counted, setCounted] = useState("")
  const t = T[lang]; CUR = lang === "ar" ? "د.م." : lang === "fr" ? "DH" : "MAD"
  const load = () => fetch("/admin/pos", { credentials: "include" }).then(async (r) => { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || r.status); return r.json() }).then(setData).catch((e) => setError(String(e.message || e)))
  useEffect(() => {
    try { const s = localStorage.getItem("cod_admin_lang"); if (s === "ar" || s === "fr" || s === "en") setLang(s) } catch {}
    const on = (e: any) => e.detail && setLang(e.detail); window.addEventListener("lamsa-lang", on)
    fetch("/admin/roles", { credentials: "include" }).then(r => r.ok ? r.json() : null).then(d => { if (d?.me) setPerm(d.me.perms.pos ?? 0) }).catch(() => {})
    load(); const id = setInterval(load, 15000)
    return () => { window.removeEventListener("lamsa-lang", on); clearInterval(id) }
  }, [])
  useEffect(() => { try { localStorage.setItem("lamsa_pos_held", JSON.stringify(held)) } catch {} }, [held])
  const products = data?.products || []
  const cats = useMemo(() => [...new Set(products.map((p: any) => p.category).filter(Boolean))], [data])
  const shown = products.filter((p: any) => (!cat || p.category === cat) &&
    (!q || p.title.toLowerCase().includes(q.toLowerCase()) || p.variants.some((v: any) => `${v.sku} ${v.barcode} ${v.size}`.toLowerCase().includes(q.toLowerCase())))).slice(0, 60)
  const showToast = (label: string, prev: any[]) => { setToast({ label, prev, at: Date.now() }); setPulse((x) => x + 1)
    setTimeout(() => setToast((cur: any) => cur && Date.now() - cur.at >= 2900 ? null : cur), 3000) }
  const add = (p: any, v: any) => { const prev = cart
    const ex = cart.find((l) => l.variant_id === v.id && !l.pending)
    setCart(ex ? cart.map((l) => l === ex ? { ...l, quantity: l.quantity + 1 } : l)
      : [...cart, { key: `${v.id}-${Date.now()}`, product_id: p.id, variant_id: v.id, title: p.title, size: v.size, variants: p.variants, unit_price: v.price, quantity: 1, line_discount: 0, thumbnail: p.thumbnail, pending: false }])
    showToast(`${p.title} · ${v.size}`, prev) }
  const addPending = (p: any) => { const prev = cart; const v = p.variants[0]
    setCart([...cart, { key: `pending-${p.id}-${Date.now()}`, product_id: p.id, variant_id: v.id, title: p.title, size: "", variants: p.variants, unit_price: v.price, quantity: 1, line_discount: 0, thumbnail: p.thumbnail, pending: true }])
    showToast(`${p.title} · ${t.chooseInCart}`, prev) }
  const subtotal = cart.reduce((a, l) => a + l.unit_price * l.quantity - Number(l.line_discount || 0), 0)
  const total = Math.max(0, subtotal * (1 - Math.min(90, Math.max(0, discPct)) / 100))
  const change = Math.max(0, Number(received || 0) - total)
  const post = async (body: any) => {
    const r = await fetch("/admin/pos", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.message || r.status); return d
  }
  const checkout = async () => {
    if (cart.some((l) => l.pending || !l.size)) { setError(t.needSize); return }
    if (payment === "cash" && received !== "" && Number(received) < total) { setError(t.needReceived); return }
    setBusy(true); setError("")
    try {
      const d = await post({ action: "sale", items: cart, cart_discount_pct: discPct, payment, received: Number(received || total), customer: cust, notes })
      setReceipt(d.order); setCart([]); setReceived(""); setDiscPct(0); setNotes(""); await load()
    } catch (e: any) { setError(String(e.message || e)) } finally { setBusy(false) }
  }
  const receiptText = (r: any) => [`LAMSA — لمسة`, `${t.order} #${r.display_id}`, ...(r.items || []).map((l: any) => `${l.title} ${l.size || ""} ×${l.quantity} — ${money(l.unit_price * l.quantity - Number(l.line_discount || 0))}`), `${t.total}: ${money(r.total)}`, `${t.received}: ${money(r.received)} · ${t.change}: ${money(r.change)}`, t.thanks].join("\n")
  const printReceipt = (r: any) => {
    const w = window.open("", "_blank", "width=380,height=640"); if (!w) return
    const esc = receiptText(r).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    w.document.write(`<html dir="${lang === "ar" ? "rtl" : "ltr"}"><head><title>${t.receipt} #${r.display_id}</title><style>body{font-family:monospace;width:72mm;margin:4mm;font-size:13px}pre{white-space:pre-wrap}</style></head><body><pre>${esc}</pre><script>window.print()</script></body></html>`)
    w.document.close()
  }
  const today = (data?.sales || []).filter((s: any) => new Date(s.created_at).toDateString() === new Date().toDateString())
  const shift = data?.open_shift
  if (!data && !error) return <div className="lamsa-full" style={fullRoot}><FullWidthStyle /><Container><Text>{t.loading}</Text></Container></div>
  return (
    <div className="lamsa-full" style={fullRoot}><FullWidthStyle />
      <Container className="lamsa-hero" style={{ background: "linear-gradient(135deg,rgba(204,255,0,.16),rgba(128,128,128,.05) 55%)", border: "1px solid rgba(204,255,0,.35)", borderRadius: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div><Text size="small" style={{ letterSpacing: 2, color: "#ccff00", fontWeight: 800 }}>LAMSA · POS</Text>
            <Heading level="h1" className="lamsa-hero-title">{t.title}</Heading><Text>{t.sub}</Text></div>
          <span style={{ ...btn(true), cursor: "default" }}>● {t.live}</span>
        </div>
      </Container>
      {toast && <div role="status" style={{ position: "fixed", bottom: 22, left: "50%", transform: "translateX(-50%)", maxWidth: "calc(100vw - 24px)", zIndex: 9999, background: "#111", color: "#fff", border: "1px solid #ccff00", borderRadius: 14, padding: "12px 16px", display: "flex", gap: 14, alignItems: "center", boxShadow: "0 14px 40px rgba(0,0,0,.45)", animation: "lamsaToast .25s ease" }}>
        <b>{t.added} {toast.label}</b>
        <button style={btn(true)} onClick={() => { setCart(toast.prev); setToast(null) }}>{t.undo}</button>
      </div>}
      {error && <Container><Text style={{ color: "#f87171", fontWeight: 700 }}>{t.err}: {error}</Text></Container>}
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit,minmax(min(430px,100%),1fr))", alignItems: "start" }}>
        <Container>
          <input style={inp} placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && shown.length === 1) { add(shown[0], shown[0].variants[0]); setQ("") } }} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "10px 0" }}>
            <button style={btn(!cat)} onClick={() => setCat("")}>{t.all}</button>
            {cats.map((c: any) => <button key={c} style={btn(cat === c)} onClick={() => setCat(c)}>{c}</button>)}
          </div>
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fill,minmax(min(150px,100%),1fr))" }}>
            {shown.map((p: any) => (
              <div key={p.id} style={card}>
                {p.thumbnail ? <img src={p.thumbnail} alt={p.title} onClick={() => addPending(p)} style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 10, cursor: "pointer" }} /> : <div onClick={() => addPending(p)} style={{ height: 120, borderRadius: 10, background: "rgba(128,128,128,.15)", cursor: "pointer" }} />}
                <div style={{ fontWeight: 800, fontSize: 13, marginTop: 8 }}>{p.title}</div>
                <div style={{ color: "#ccff00", fontWeight: 900 }}>{money(p.variants[0].price)}</div>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6 }}>
                  {p.variants.map((v: any) => <button key={v.id} title={`${t.pickSize} ${v.size}`} style={{ ...btn(), padding: "5px 9px", fontSize: 12 }} onClick={() => add(p, v)}>{v.size || "+"}{v.stock != null ? ` · ${v.stock}` : ""}</button>)}
                </div>
              </div>))}
          </div>
        </Container>
        <div style={{ display: "grid", gap: 14 }}>
          <Container>
            <Heading key={pulse} level="h2" style={{ display: "inline-block", animation: pulse ? "lamsaPulse .45s ease" : undefined }}>{t.cart} ({cart.reduce((a, l) => a + l.quantity, 0)})</Heading><style>{`@keyframes lamsaPulse{0%{transform:scale(1)}40%{transform:scale(1.18);color:#ccff00}100%{transform:scale(1)}} @keyframes lamsaToast{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}`}</style>
            {!cart.length && <Text>{t.empty}</Text>}
            {cart.map((l) => (
              <div key={l.key || l.variant_id} style={{ display: "grid", gap: 6, padding: "10px 0", borderBottom: "1px solid rgba(128,128,128,.2)", ...(l.pending ? { outline: "2px solid #facc15", borderRadius: 10, paddingInline: 8 } : {}) }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b>{l.title}{l.size ? ` · ${l.size}` : ` · ⚠️ ${t.chooseInCart}`}</b><b>{money(l.unit_price * l.quantity - Number(l.line_discount || 0))}</b></div>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <select aria-label={t.pickSize} style={{ ...inp, width: 110, ...(l.pending ? { borderColor: "#facc15", borderWidth: 2 } : {}) }} value={l.pending ? "" : l.variant_id}
                    onChange={(e) => { const v = (l.variants || []).find((x: any) => x.id === e.target.value); if (v) setCart(cart.map((x) => x === l ? { ...x, variant_id: v.id, size: v.size, unit_price: v.price, pending: false } : x)) }}>
                    <option value="">{t.pickSize}</option>
                    {(l.variants || []).map((v: any) => <option key={v.id} value={v.id}>{v.size}</option>)}
                  </select>
                  <button aria-label="−" style={btn()} onClick={() => setCart(cart.map((x) => x === l ? { ...x, quantity: Math.max(1, x.quantity - 1) } : x))}>−</button>
                  <b>{l.quantity}</b>
                  <button aria-label="+" style={btn()} onClick={() => setCart(cart.map((x) => x === l ? { ...x, quantity: x.quantity + 1 } : x))}>+</button>
                  <label style={{ fontSize: 12 }}>{t.lineDisc} <input type="number" min="0" style={{ ...inp, width: 80, display: "inline-block" }} value={l.line_discount}
                    onChange={(e) => setCart(cart.map((x) => x === l ? { ...x, line_discount: Number(e.target.value || 0) } : x))} /></label>
                  <button aria-label={t.clear} style={btn()} onClick={() => setCart(cart.filter((x) => x !== l))}>✕</button>
                </div>
              </div>))}
            <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>{t.subtotal}</span><b>{money(subtotal)}</b></div>
              <label>{t.cartDisc} <input type="number" min="0" max="90" style={{ ...inp, width: 90, display: "inline-block" }} value={discPct} onChange={(e) => setDiscPct(Number(e.target.value || 0))} /></label>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22 }}><span>{t.total}</span><b style={{ color: "#ccff00" }}>{money(total)}</b></div>
            </div>
            <Heading level="h3" style={{ marginTop: 14 }}>{t.customer}</Heading>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit,minmax(min(140px,100%),1fr))" }}>
              <input style={inp} placeholder={t.name} value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} />
              <input style={inp} dir="ltr" inputMode="tel" placeholder={t.phone} value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })} />
              <input style={inp} placeholder={t.city} value={cust.city} onChange={(e) => setCust({ ...cust, city: e.target.value })} />
              <input style={inp} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
              {[["cash", t.cash], ["cod", t.cod], ["card", t.card]].map(([v, l]) => <button key={v} style={btn(payment === v)} onClick={() => setPayment(v)}>{l}</button>)}
            </div>
            {payment === "cash" && <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
              <label>{t.received} <input type="number" min="0" style={{ ...inp, width: 130, display: "inline-block" }} value={received} onChange={(e) => setReceived(e.target.value)} /></label>
              <b>{t.change}: {money(change)}</b></div>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              <button style={{ ...btn(true), flex: 1, fontSize: 17 }} disabled={!cart.length || busy || perm < 2} onClick={checkout}>{t.checkout} · {money(total)}</button>
              <button style={btn()} disabled={!cart.length} onClick={() => { setHeld([...held, { at: Date.now(), cart, cust }]); setCart([]) }}>{t.hold}</button>
              <button style={btn()} disabled={!cart.length} onClick={() => setCart([])}>{t.clear}</button>
            </div>
            {!!held.length && <div style={{ marginTop: 12 }}><b>{t.held}</b>{held.map((h, i) => (
              <div key={h.at} style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 6 }}>
                <span>{new Date(h.at).toLocaleTimeString()} · {h.cart.reduce((a: number, l: any) => a + l.quantity, 0)} · {money(h.cart.reduce((a: number, l: any) => a + l.unit_price * l.quantity, 0))}</span>
                <button style={btn()} onClick={() => { setCart(h.cart); setCust(h.cust || cust); setHeld(held.filter((_, j) => j !== i)) }}>{t.resume}</button>
              </div>))}</div>}
          </Container>
          {receipt && <Container style={{ border: "1px solid rgba(204,255,0,.5)", borderRadius: 14 }}>
            <Heading level="h2">{t.done} · {t.order} #{receipt.display_id}</Heading>
            <pre style={{ whiteSpace: "pre-wrap", fontFamily: "monospace" }}>{receiptText(receipt)}</pre>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button style={btn(true)} onClick={() => printOrderDoc({ ...receipt, name: receipt.customer?.name, phone: receipt.customer?.phone, city: receipt.customer?.city }, "bon", lang)}>{t.print}</button>
              <button style={btn()} onClick={() => printOrderDoc({ ...receipt, name: receipt.customer?.name, phone: receipt.customer?.phone, city: receipt.customer?.city }, "facture", lang)}>{t.facture}</button>
              <button style={btn()} onClick={() => printOrderDoc({ ...receipt, name: receipt.customer?.name, phone: receipt.customer?.phone, city: receipt.customer?.city }, "label100", lang)}>{t.label} 100×150</button>
              <button style={btn()} onClick={() => printOrderDoc({ ...receipt, name: receipt.customer?.name, phone: receipt.customer?.phone, city: receipt.customer?.city }, "label80", lang)}>{t.label} 80</button>
              {receipt.customer?.phone && <a style={{ ...btn(), textDecoration: "none" }} target="_blank" rel="noreferrer"
                href={`https://wa.me/212${String(receipt.customer.phone).replace(/\D/g, "").replace(/^212/, "").replace(/^0/, "")}?text=${encodeURIComponent(receiptText(receipt))}`}>{t.waReceipt}</a>}
            </div>
          </Container>}
          <Container>
            <Heading level="h2">{t.shift}</Heading>
            {!shift ? <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit,minmax(min(150px,100%),1fr))", marginTop: 10 }}>
              <input style={inp} type="number" min="0" placeholder={t.startCash} value={startCash} onChange={(e) => setStartCash(e.target.value)} />
              <input style={inp} placeholder={t.cashier} value={cashier} onChange={(e) => setCashier(e.target.value)} />
              <button style={btn(true)} onClick={async () => { await post({ action: "open_shift", starting_cash: Number(startCash || 0), cashier }).catch((e) => setError(e.message)); load() }}>{t.openShift}</button>
              <Text>{t.noShift}</Text></div>
            : <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
              <Text>{t.openSince} {new Date(shift.opened_at).toLocaleString()} {shift.cashier ? `· ${shift.cashier}` : ""} · {shift.sales_count} {t.sales}</Text>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}><span>{t.cash}: <b>{money(shift.cash_sales)}</b></span><span>{t.card}: <b>{money(shift.card_sales)}</b></span><span>{t.cod}: <b>{money(shift.cod_sales)}</b></span><span>{t.expected}: <b style={{ color: "#ccff00" }}>{money(shift.expected_cash)}</b></span></div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <input style={{ ...inp, width: 170 }} type="number" min="0" placeholder={t.counted} value={counted} onChange={(e) => setCounted(e.target.value)} />
                {counted !== "" && <b>{t.diff}: {money(Number(counted) - shift.expected_cash)}</b>}
                <button style={btn(true)} onClick={async () => { const d = await post({ action: "close_shift", shift_id: shift.id, counted_cash: Number(counted || 0) }).catch((e) => setError(e.message)); if (d) setCounted(""); load() }}>{t.closeShift}</button>
              </div></div>}
            {!!(data?.shifts || []).filter((s: any) => s.closed_at).length && <div style={{ marginTop: 12 }}>
              {(data.shifts.filter((s: any) => s.closed_at).slice(0, 5)).map((s: any) => <div key={s.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13 }}>
                <span>{new Date(s.opened_at).toLocaleDateString()} · {s.sales_count} {t.sales}</span><span>{t.expected} {money(s.expected_cash)} · {t.counted} {money(s.counted_cash)} · {t.diff} <b style={{ color: s.difference ? "#f87171" : "#ccff00" }}>{money(s.difference)}</b></span></div>)}
            </div>}
          </Container>
          <Container>
            <Heading level="h2">{t.salesToday}: {today.length} · {money(today.reduce((a: number, s: any) => a + s.total - s.refunded, 0))}</Heading>
            <Heading level="h3" style={{ marginTop: 10 }}>{t.history}</Heading>
            {(data?.sales || []).slice(0, 15).map((s: any) => (
              <div key={s.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "8px 0", borderBottom: "1px solid rgba(128,128,128,.18)", flexWrap: "wrap" }}>
                <span><b>#{s.display_id}</b> · {new Date(s.created_at).toLocaleString()} · {s.items.map((i: any) => `${i.title} ×${i.quantity}`).join(", ")}{s.refunded ? ` · ${t.refund} ${money(s.refunded)}` : ""}</span>
                <span style={{ display: "flex", gap: 6, alignItems: "center" }}><b>{money(s.total)}</b>
                  <button style={btn()} onClick={() => printOrderDoc({ ...s, payment: s.payment, received: s.received, change: s.change, discount: s.discount }, "bon", lang)}>{t.print}</button>
                  {perm >= 3 && !s.refunded && <button style={btn()} onClick={async () => { if (confirm(`${t.refund} #${s.display_id} — ${money(s.total)}?`)) { await post({ action: "refund", order_id: s.id }).catch((e) => setError(e.message)); load() } }}>{t.refund}</button>}
                </span>
              </div>))}
          </Container>
        </div>
      </div>
    </div>
  )
}
export const config = defineRouteConfig({ icon: ShoppingCart, label: "lamsaMenu.pos", rank: 3, translationNs: "translation" })
export default Page
