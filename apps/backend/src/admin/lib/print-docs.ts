/** Professional order documents: bon, facture, parcel label. Exact print sizes. */
export type DocOrder = {
  display_id: any; created_at?: string; name?: string; phone?: string; city?: string
  address?: string; quartier?: string; notes?: string; total: number; shipping?: number
  discount?: number; payment?: string; received?: number; change?: number
  items: { title: string; size?: string; quantity: number; unit_price: number; line_discount?: number }[]
}
const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string))
const L: Record<string, any> = {
  ar: { bon: "بون الطلب", facture: "فاتورة", order: "طلب", date: "التاريخ", customer: "الزبون", phone: "الهاتف", city: "المدينة", address: "العنوان", product: "المنتج", size: "المقاس", qty: "الكمية", unit: "ثمن الوحدة", lineTotal: "المجموع", subtotal: "المجموع الفرعي", discount: "الخصم", delivery: "التوصيل", total: "المجموع النهائي", payment: "الدفع", cash: "نقداً", cod: "الدفع عند الاستلام", card: "بطاقة", received: "المستلم", change: "الصرف", notes: "ملاحظة", thanks: "شكراً على ثقتكم في لمسة", seller: "البائع", invoiceNo: "رقم الفاتورة", ht: "المجموع بلا TVA", tva: "TVA", ttc: "المجموع TTC", sender: "المرسل", cur: "د.م." },
  fr: { bon: "Bon de commande", facture: "Facture", order: "Commande", date: "Date", customer: "Client", phone: "Téléphone", city: "Ville", address: "Adresse", product: "Produit", size: "Taille", qty: "Qté", unit: "Prix unit.", lineTotal: "Total", subtotal: "Sous-total", discount: "Remise", delivery: "Livraison", total: "Total à payer", payment: "Paiement", cash: "Espèces", cod: "Paiement à la livraison", card: "Carte", received: "Reçu", change: "Monnaie", notes: "Note", thanks: "Merci de votre confiance — LAMSA", seller: "Vendeur", invoiceNo: "N° facture", ht: "Total HT", tva: "TVA", ttc: "Total TTC", sender: "Expéditeur", cur: "DH" },
  en: { bon: "Order receipt", facture: "Invoice", order: "Order", date: "Date", customer: "Customer", phone: "Phone", city: "City", address: "Address", product: "Product", size: "Size", qty: "Qty", unit: "Unit price", lineTotal: "Total", subtotal: "Subtotal", discount: "Discount", delivery: "Delivery", total: "Grand total", payment: "Payment", cash: "Cash", cod: "Cash on delivery", card: "Card", received: "Received", change: "Change", notes: "Note", thanks: "Thanks for trusting LAMSA", seller: "Seller", invoiceNo: "Invoice no.", ht: "Total excl. VAT", tva: "VAT", ttc: "Total incl. VAT", sender: "Sender", cur: "MAD" },
}
const barcodeSvg = (text: string, h = 54) => {
  let x = 0; const bars: string[] = []
  const push = (w: number, black: boolean) => { if (black) bars.push(`<rect x="${x}" y="0" width="${w}" height="${h}"/>`); x += w }
  push(2, true); push(1, false); push(1, true); push(2, false)
  for (const ch of text) { const n = ch.charCodeAt(0); for (let i = 0; i < 5; i++) push(((n >> i) & 1) + 1, i % 2 === 0) }
  push(2, true); push(1, false); push(2, true)
  return `<svg viewBox="0 0 ${x} ${h}" style="width:100%;height:${h}px" preserveAspectRatio="none" fill="#000">${bars.join("")}</svg>`
}
async function settings() {
  try { const r = await fetch("/admin/store-settings", { credentials: "include" }); return (await r.json()).settings || {} } catch { return {} }
}
function openDoc(html: string) {
  const w = window.open("", "_blank"); if (!w) return
  w.document.write(html); w.document.close()
}
const baseCss = `*{box-sizing:border-box}body{font-family:Arial,'Segoe UI',sans-serif;color:#111;margin:0}
.logo{font-size:30px;font-weight:900}.logo span{color:#7a9a00}.volt{height:5px;background:#ccff00;border-radius:3px;margin:10px 0 18px}
table{width:100%;border-collapse:collapse;margin:14px 0}th{background:#111;color:#ccff00;padding:9px;text-align:start;font-size:13px}
td{padding:9px;border-bottom:1px solid #ddd;font-size:14px}.tot{margin-inline-start:auto;width:300px}
.tot div{display:flex;justify-content:space-between;padding:6px 0}.grand{font-size:21px;font-weight:900;border-top:3px solid #ccff00}
.meta{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}.box{border:1px solid #ddd;border-radius:12px;padding:14px;min-width:240px}
h1{margin:0;font-size:26px}.muted{color:#555}`

export async function printOrderDoc(o: DocOrder, kind: "bon" | "facture" | "label100" | "label80", lang: string) {
  const t = L[lang] || L.ar; const dir = lang === "ar" ? "rtl" : "ltr"
  const s = await settings()
  const money = (n: any) => `${Number(n || 0).toLocaleString("fr-MA", { maximumFractionDigits: 2 })} ${t.cur}`
  const date = new Date(o.created_at || Date.now()).toLocaleString(lang === "ar" ? "ar-MA" : "fr-MA")
  const subtotal = o.items.reduce((a, i) => a + i.unit_price * i.quantity - Number(i.line_discount || 0), 0)
  const discount = Number(o.discount || 0)
  const payLabel = o.payment === "card" ? t.card : o.payment === "cash" ? t.cash : t.cod
  const wa = s.whatsapp ? `WhatsApp: +${String(s.whatsapp).replace(/\D/g, "")}` : ""
  if (kind.startsWith("label")) {
    const wmm = kind === "label100" ? 100 : 80, hmm = kind === "label100" ? 150 : 120
    openDoc(`<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><title>${t.order} #${esc(o.display_id)}</title>
    <style>@page{size:${wmm}mm ${hmm}mm;margin:0}${baseCss}body{width:${wmm}mm;height:${hmm}mm;padding:5mm;overflow:hidden}
    .big{font-size:${kind === "label100" ? 34 : 27}px;font-weight:900;line-height:1.15}.phone{font-size:${kind === "label100" ? 27 : 22}px;font-weight:900;direction:ltr;text-align:${dir === "rtl" ? "right" : "left"}}
    .cod{background:#111;color:#ccff00;border-radius:10px;padding:10px;font-size:${kind === "label100" ? 23 : 19}px;font-weight:900;text-align:center;margin:8px 0}
    .items{font-size:15px;line-height:1.5}</style></head><body>
    <div style="display:flex;justify-content:space-between;align-items:center"><div class="logo">لمسة <span>LAMSA</span></div><div style="font-size:24px;font-weight:900">#${esc(o.display_id)}</div></div>
    <div class="volt"></div>
    <div class="big">${esc(o.name || t.customer)}</div>
    <div class="phone">${esc(o.phone || "")}</div>
    <div style="font-size:21px;font-weight:800">${esc(o.city || "")}${o.quartier ? ` — ${esc(o.quartier)}` : ""}</div>
    <div style="font-size:16px">${esc(o.address || "")}</div>
    <div class="cod">${t.cod}: ${money(o.total)}</div>
    <div class="items">${o.items.map((i) => `• ${esc(i.title)}${i.size ? ` (${esc(i.size)})` : ""} ×${i.quantity}`).join("<br>")}</div>
    ${o.notes ? `<div style="margin-top:6px">${t.notes}: ${esc(o.notes)}</div>` : ""}
    <div style="margin-top:10px">${barcodeSvg(`LAMSA-${o.display_id}`)}</div>
    <div style="text-align:center;font-family:monospace">LAMSA-${esc(o.display_id)}</div>
    <div class="muted" style="margin-top:6px">${t.sender}: LAMSA — لمسة ${wa ? `· ${esc(wa)}` : ""}</div>
    <script>window.onload=()=>window.print()</script></body></html>`)
    return
  }
  const tvaRate = Number(s.seller_tva_rate || 0)
  const ht = tvaRate ? o.total / (1 + tvaRate / 100) : o.total
  const sellerLines = [s.seller_name || "LAMSA — لمسة", s.seller_address, s.seller_ice ? `ICE: ${s.seller_ice}` : "",
    s.seller_rc ? `RC: ${s.seller_rc}` : "", s.seller_tva_id ? `TVA: ${s.seller_tva_id}` : "", wa].filter(Boolean)
  openDoc(`<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><title>${kind === "facture" ? t.facture : t.bon} #${esc(o.display_id)}</title>
  <style>@page{size:A4;margin:14mm}${baseCss}</style></head><body>
  <div class="meta"><div><div class="logo">لمسة <span>LAMSA</span></div><div class="muted">${sellerLines.map(esc).join("<br>")}</div></div>
  <div style="text-align:end"><h1>${kind === "facture" ? t.facture : t.bon}</h1>
  <div>${kind === "facture" ? `${t.invoiceNo}: INV-${esc(o.display_id)}<br>` : ""}${t.order} #${esc(o.display_id)}<br>${t.date}: ${esc(date)}</div></div></div>
  <div class="volt"></div>
  <div class="box"><b>${t.customer}:</b> ${esc(o.name || "—")}<br>${t.phone}: <span dir="ltr">${esc(o.phone || "—")}</span><br>
  ${t.city}: ${esc(o.city || "—")}${o.quartier ? ` — ${esc(o.quartier)}` : ""}<br>${t.address}: ${esc(o.address || "—")}</div>
  <table><thead><tr><th>${t.product}</th><th>${t.size}</th><th>${t.qty}</th><th>${t.unit}</th><th>${t.lineTotal}</th></tr></thead>
  <tbody>${o.items.map((i) => `<tr><td>${esc(i.title)}</td><td>${esc(i.size || "—")}</td><td>${i.quantity}</td><td>${money(i.unit_price)}</td><td>${money(i.unit_price * i.quantity - Number(i.line_discount || 0))}</td></tr>`).join("")}</tbody></table>
  <div class="tot">
    <div><span>${t.subtotal}</span><b>${money(subtotal)}</b></div>
    ${discount ? `<div><span>${t.discount}</span><b>−${money(discount)}</b></div>` : ""}
    <div><span>${t.delivery}</span><b>${money(o.shipping || 0)}</b></div>
    ${kind === "facture" && tvaRate ? `<div><span>${t.ht}</span><b>${money(ht)}</b></div><div><span>${t.tva} ${tvaRate}%</span><b>${money(o.total - ht)}</b></div>` : ""}
    <div class="grand"><span>${kind === "facture" ? t.ttc : t.total}</span><span>${money(o.total)}</span></div>
    <div><span>${t.payment}</span><b>${payLabel}</b></div>
    ${o.received ? `<div><span>${t.received}</span><b>${money(o.received)}</b></div><div><span>${t.change}</span><b>${money(o.change || 0)}</b></div>` : ""}
  </div>
  ${o.notes ? `<p>${t.notes}: ${esc(o.notes)}</p>` : ""}
  <div style="margin-top:26px">${barcodeSvg(`LAMSA-${o.display_id}`, 44)}<div style="text-align:center;font-family:monospace">LAMSA-${esc(o.display_id)}</div></div>
  <p style="text-align:center;font-weight:800;margin-top:18px">${t.thanks}${wa ? `<br><span dir="ltr">${esc(wa)}</span>` : ""}</p>
  <script>window.onload=()=>window.print()</script></body></html>`)
}
