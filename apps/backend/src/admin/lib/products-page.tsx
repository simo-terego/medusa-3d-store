import { Container, Heading, Text, Badge, Button, Input } from "@medusajs/ui"
import { useEffect, useMemo, useRef, useState } from "react"
import { FullWidthStyle, fullRoot, responsiveGrid } from "./full-width"
import { StoreImportPanel } from "./store-import-panel"

type Lang = "ar" | "fr" | "en"
const T: Record<Lang, any> = {
  ar: { title: "المنتجات", sub: "المنتجات والستوك والمخزون في صفحة وحدة: الصور، الحالة، الثمن، الربح، والمقاسات.", live: "مباشر", loading: "كنحمّل المنتجات…", error: "وقع مشكل", retry: "عاود المحاولة",
    total: "كل المنتجات", published: "منشور", draft: "مسودة", low: "ستوك قليل", out: "سالا الستوك", photoWarn: "خاص صور",
    search: "قلّب بالاسم، SKU ولا المصدر…", all: "الكل", status: "الحالة", category: "الفئة", source: "المصدر", lowOnly: "غير الستوك القليل",
    create: "زيد منتج", import: "استيراد", export: "تصدير CSV", edit: "عدّل", variants: "المقاسات والستوك", save: "حفظ", saved: "تحفظ ✓", saving: "كنحفظ…",
    price: "الثمن", profit: "الربح/العمولة", photos: "صور", stock: "الستوك", unmanaged: "ما كيتحسبش", none: "حتى منتج ما كاين بهاد الفلتر.",
    tabs: { products: "المنتجات", collections: "المجموعات", categories: "الفئات", options: "الخيارات", low: "تنبيه الستوك", import: "استيراد وتجسس 🕵️" },
    manage: "سيّر في Medusa", selectPage: "ختار هاد الصفحة", selectAllFiltered: "ختار كل المفلتر", selected: "مختار", clearSel: "مسح الاختيار", bulkDelete: "حذف المختار", bulkPublish: "فعّل (نشر)", bulkDraft: "عطّل (مسودة)", bulkExport: "تصدير المختار", confirmDeleteTitle: "حذف المنتجات؟", confirmDeleteText: "غادي تحذف {n} منتج نهائياً. هاد العملية ما كترجعش!", cancel: "إلغاء", confirmDelete: "آه، حذف", bulkDone: "تم ✓", productsIn: "منتج", noCollection: "بلا مجموعة", values: "قيم", readOnly: "قراءة فقط — ما عندكش صلاحية التعديل" },
  fr: { title: "Produits", sub: "Produits, stock et inventaire en une page : photos, statut, prix, gain et tailles.", live: "En direct", loading: "Chargement des produits…", error: "Un problème est survenu", retry: "Réessayer",
    total: "Tous les produits", published: "Publié", draft: "Brouillon", low: "Stock faible", out: "Rupture", photoWarn: "Photos manquantes",
    search: "Rechercher par nom, SKU ou source…", all: "Tout", status: "Statut", category: "Catégorie", source: "Source", lowOnly: "Stock faible seulement",
    create: "Ajouter un produit", import: "Importer", export: "Exporter CSV", edit: "Modifier", variants: "Tailles et stock", save: "Enregistrer", saved: "Enregistré ✓", saving: "Enregistrement…",
    price: "Prix", profit: "Gain/commission", photos: "photos", stock: "Stock", unmanaged: "non géré", none: "Aucun produit avec ce filtre.",
    tabs: { products: "Produits", collections: "Collections", categories: "Catégories", options: "Options", low: "Alertes stock", import: "Import & espion 🕵️" },
    manage: "Gérer dans Medusa", selectPage: "Cocher la page", selectAllFiltered: "Cocher tout le filtre", selected: "sélectionné(s)", clearSel: "Effacer", bulkDelete: "Supprimer", bulkPublish: "Activer (publier)", bulkDraft: "Désactiver (brouillon)", bulkExport: "Exporter la sélection", confirmDeleteTitle: "Supprimer les produits ?", confirmDeleteText: "{n} produit(s) seront supprimés définitivement. Irréversible !", cancel: "Annuler", confirmDelete: "Oui, supprimer", bulkDone: "Fait ✓", productsIn: "produit(s)", noCollection: "Sans collection", values: "valeurs", readOnly: "Lecture seule — pas de droit de modification" },
  en: { title: "Products", sub: "Products, stock and inventory in one page: photos, status, price, profit and sizes.", live: "Live", loading: "Loading products…", error: "Something went wrong", retry: "Retry",
    total: "All products", published: "Published", draft: "Draft", low: "Low stock", out: "Out of stock", photoWarn: "Needs photos",
    search: "Search by name, SKU or source…", all: "All", status: "Status", category: "Category", source: "Source", lowOnly: "Low stock only",
    create: "Add product", import: "Import", export: "Export CSV", edit: "Edit", variants: "Sizes & stock", save: "Save", saved: "Saved ✓", saving: "Saving…",
    price: "Price", profit: "Profit/commission", photos: "photos", stock: "Stock", unmanaged: "unmanaged", none: "No products with this filter.",
    tabs: { products: "Products", collections: "Collections", categories: "Categories", options: "Options", low: "Stock alerts", import: "Import & spy 🕵️" },
    manage: "Manage in Medusa", selectPage: "Select page", selectAllFiltered: "Select all filtered", selected: "selected", clearSel: "Clear", bulkDelete: "Delete selected", bulkPublish: "Activate (publish)", bulkDraft: "Deactivate (draft)", bulkExport: "Export selected", confirmDeleteTitle: "Delete products?", confirmDeleteText: "{n} product(s) will be permanently deleted. This cannot be undone!", cancel: "Cancel", confirmDelete: "Yes, delete", bulkDone: "Done ✓", productsIn: "product(s)", noCollection: "No collection", values: "values", readOnly: "Read only — no edit permission" },
}
const card: React.CSSProperties = { border: "1px solid rgba(128,128,128,.25)", borderRadius: 14, padding: 16, background: "rgba(128,128,128,.06)" }
const selectStyle: React.CSSProperties = { minHeight: 40, borderRadius: 10, padding: "6px 10px", background: "rgba(128,128,128,.12)", color: "inherit", border: "1px solid rgba(128,128,128,.35)" }

export const ProductsPage = () => {
  const [lang, setLang] = useState<Lang>(() => (typeof localStorage !== "undefined" && (localStorage.getItem("cod_admin_lang") as Lang)) || "ar")
  const t = T[lang]
  const cur = lang === "ar" ? "د.م." : lang === "fr" ? "DH" : "MAD"
  const money = (n: any) => n == null ? "—" : `${Number(n).toLocaleString("fr-MA", { maximumFractionDigits: 0 })} ${cur}`
  useEffect(() => { const on = (e: any) => { if (["ar", "fr", "en"].includes(e.detail)) setLang(e.detail) }; window.addEventListener("lamsa-lang", on); return () => window.removeEventListener("lamsa-lang", on) }, [])
  const canEdit = useMemo(() => { try { const p = JSON.parse(localStorage.getItem("lamsa_perms") || "null"); return !p || Math.max(p.products_stock ?? 0, p.inventory ?? 0, p.medusa_products ?? 0) >= 2 } catch { return true } }, [])
  const [products, setProducts] = useState<any[] | null>(null)
  const [err, setErr] = useState("")
  const [tab, setTab] = useState("products")
  const [q, setQ] = useState(""); const [status, setStatus] = useState("all"); const [cat, setCat] = useState("all"); const [src, setSrc] = useState("all"); const [lowOnly, setLowOnly] = useState(false)
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkMsg, setBulkMsg] = useState("")
  const [qty, setQty] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState<Record<string, string>>({})
  const editing = useRef(false)
  const load = () => fetch("/admin/cod", { credentials: "include" }).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
    .then((d) => { setProducts(d.products || []); setErr("") }).catch((e) => setErr(String(e?.message || e)))
  useEffect(() => { load(); const id = setInterval(() => { if (!editing.current && !document.hidden) load() }, 15000); return () => clearInterval(id) }, [])
  const all = products || []
  const cats = useMemo(() => [...new Set(all.flatMap((p: any) => p.categories || []))].sort(), [products])
  const sources = useMemo(() => [...new Set(all.map((p: any) => p.source_brand).filter(Boolean))].sort(), [products])
  const isLow = (p: any) => p.status === "published" && p.stock != null && p.stock <= 5
  const filtered = all.filter((p: any) =>
    (status === "all" || p.status === status) &&
    (cat === "all" || (p.categories || []).includes(cat)) &&
    (src === "all" || p.source_brand === src) &&
    (!lowOnly || isLow(p)) &&
    (!q || `${p.title} ${p.handle} ${p.source_brand} ${(p.variants || []).map((v: any) => v.sku).join(" ")}`.toLowerCase().includes(q.toLowerCase())))
  const kpis = [
    [t.total, all.length, "#ccff00"], [t.published, all.filter((p: any) => p.status === "published").length, "#22c55e"],
    [t.draft, all.filter((p: any) => p.status !== "published").length, "#94a3b8"],
    [t.low, all.filter(isLow).length, "#facc15"], [t.out, all.filter((p: any) => p.status === "published" && p.stock != null && p.stock <= 0).length, "#f87171"],
    [t.photoWarn, all.filter((p: any) => p.photo_warning).length, "#fb923c"],
  ]
  const saveStock = async (v: any) => {
    const value = Math.max(0, Math.round(Number(qty[v.id] ?? v.stock ?? 0)))
    setMsg((m) => ({ ...m, [v.id]: t.saving }))
    try {
      const r = await fetch("/admin/cod", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "stock_set", variant_id: v.id, quantity: value }) })
      if (!r.ok) throw new Error(String(r.status))
      setMsg((m) => ({ ...m, [v.id]: t.saved })); editing.current = false; load()
    } catch (e: any) { setMsg((m) => ({ ...m, [v.id]: `${t.error} (${e?.message || e})` })) }
  }
  const exportCsv = () => {
    const rows = [["title", "handle", "status", "category", "collection", "source", "price_mad", "profit_mad", "photos", "stock"],
      ...filtered.map((p: any) => [p.title, p.handle, p.status, (p.categories || []).join("|"), p.collection, p.source_brand, p.price_mad ?? "", p.profit_mad ?? "", p.photos, p.stock ?? ""])]
    const csv = rows.map((r) => r.map((c: any) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n")
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "lamsa-products.csv"; a.click()
  }
  const grouped = (key: (p: any) => string[]) => {
    const m: Record<string, number> = {}
    for (const p of all) for (const k of key(p)) m[k] = (m[k] || 0) + 1
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }
  const tabBtn = (id: string, label: string) => (
    <button key={id} onClick={() => setTab(id)} style={{ cursor: "pointer", borderRadius: 999, padding: "8px 16px", fontWeight: 800,
      border: "1px solid rgba(128,128,128,.4)", background: tab === id ? "#ccff00" : "transparent", color: tab === id ? "#111" : "inherit" }}>{label}</button>
  )
  const visibleList = () => (tab === "low" ? filtered.filter(isLow) : filtered)
  const bulk = async (action: string) => {
    setBulkBusy(true); setBulkMsg("")
    try {
      const r = await fetch("/admin/products-bulk", { method: "POST", credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, ids: [...selected] }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.message || String(r.status))
      setBulkMsg(j.message_ar || `${t.bulkDone} (${j.count})`)
      setSelected(new Set()); setConfirmDelete(false); load()
    } catch (e: any) { setBulkMsg(String(e?.message || e)) } finally { setBulkBusy(false) }
  }
  const exportSelected = () => {
    const rows = [["title","handle","status","price_mad","stock","source"],
      ...all.filter((p: any) => selected.has(p.id)).map((p: any) =>
        [p.title, p.handle, p.status, p.price_mad ?? "", p.stock ?? "", p.source_brand || ""])]
    const csv = rows.map((r) => r.map((c: any) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }))
    a.download = "lamsa-products-selected.csv"; a.click(); URL.revokeObjectURL(a.href)
  }
  const productRow = (p: any) => (
    <div key={p.id} style={{ ...card, padding: 12 }}>
      <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
        <input type="checkbox" aria-label={p.title} checked={selected.has(p.id)}
          style={{ width: 20, height: 20, flex: "none", cursor: "pointer" }}
          onChange={(e) => setSelected((s) => { const n = new Set(s); e.target.checked ? n.add(p.id) : n.delete(p.id); return n })} />
        {p.thumbnail ? <img src={p.thumbnail.startsWith("/") ? `http://${window.location.hostname}:8000${p.thumbnail}` : p.thumbnail} alt="" loading="lazy" style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 12, flex: "none" }} />
          : <div style={{ width: 64, height: 64, borderRadius: 12, background: "rgba(128,128,128,.2)", flex: "none" }} />}
        <div style={{ flex: "1 1 260px", minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{p.title}</div>
          <Text size="small">{[(p.categories || []).join(" · "), p.collection, p.source_brand].filter(Boolean).join(" — ")}</Text>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
            <Badge color={p.status === "published" ? "green" : "grey"}>{p.status === "published" ? t.published : t.draft}</Badge>
            <Badge color={p.photo_warning ? "orange" : "grey"}>{p.photos} {t.photos}{p.photo_warning ? " ⚠" : ""}</Badge>
            {isLow(p) && <Badge color={p.stock <= 0 ? "red" : "orange"}>{p.stock <= 0 ? t.out : t.low}: {p.stock}</Badge>}
          </div>
        </div>
        <div style={{ textAlign: "center", minWidth: 100 }}><Text size="small">{t.price}</Text><div style={{ fontWeight: 900, fontSize: 18 }}>{money(p.price_mad)}</div></div>
        <div style={{ textAlign: "center", minWidth: 100 }}><Text size="small">{t.profit}</Text><div style={{ fontWeight: 800, color: "#a3e635" }}>{money(p.profit_mad)}</div></div>
        <div style={{ textAlign: "center", minWidth: 80 }}><Text size="small">{t.stock}</Text><div style={{ fontWeight: 900, fontSize: 18 }}>{p.stock ?? "—"}</div></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))}>{t.variants} ({(p.variants || []).length})</Button>
          <a href={`/app/products/${p.id}`} style={{ textDecoration: "none" }}><Button variant="secondary">{t.edit}</Button></a>
        </div>
      </div>
      {open[p.id] && (
        <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
          {(p.variants || []).map((v: any) => (
            <div key={v.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", borderTop: "1px solid rgba(128,128,128,.2)", paddingTop: 8 }}>
              <div style={{ flex: "1 1 180px" }}><b>{v.size || v.title}</b>{v.sku ? <Text size="small">SKU: {v.sku}</Text> : null}</div>
              <div style={{ minWidth: 90 }}>{money(v.price_mad)}</div>
              {v.manage_inventory ? (<>
                <Input type="number" min={0} disabled={!canEdit} style={{ width: 110 }}
                  value={qty[v.id] ?? String(v.stock ?? 0)}
                  onFocus={() => { editing.current = true }}
                  onChange={(e: any) => setQty((s) => ({ ...s, [v.id]: e.target.value }))} />
                <Button disabled={!canEdit} onClick={() => saveStock(v)}>{t.save}</Button>
                {msg[v.id] && <Text size="small">{msg[v.id]}</Text>}
              </>) : <Badge color="grey">{t.unmanaged}</Badge>}
            </div>
          ))}
          {!canEdit && <Text size="small">{t.readOnly}</Text>}
        </div>
      )}
    </div>
  )
  return (
    <div className="lamsa-full" dir={lang === "ar" ? "rtl" : "ltr"} style={fullRoot}>
      <FullWidthStyle />
      <Container className="lamsa-hero" style={{ background: "linear-gradient(135deg,#15151c,#1d2410)", color: "#f5f5f0", borderRadius: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <div style={{ color: "#ccff00", fontWeight: 800, letterSpacing: 2, fontSize: 12 }}>LAMSA · COD</div>
            <div className="lamsa-hero-title" style={{ fontWeight: 900, marginTop: 6 }}>{t.title}</div>
            <div style={{ opacity: .8, marginTop: 4, fontSize: 14 }}>{t.sub}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ color: "#ccff00", fontWeight: 800 }}>● {t.live}</span>
            <a href="/app/products/create" style={{ textDecoration: "none" }}><Button>{t.create}</Button></a>
            <a href="/app/products" style={{ textDecoration: "none" }}><Button variant="secondary">{t.import}</Button></a>
            <Button variant="secondary" onClick={exportCsv}>{t.export}</Button>
          </div>
        </div>
      </Container>
      {err && !products && <Container><Heading level="h2">{t.error}</Heading><Text>{err}</Text><Button onClick={load}>{t.retry}</Button></Container>}
      {!products && !err && <Container><Text>{t.loading}</Text></Container>}
      {products && (<>
        <div style={responsiveGrid(150)}>
          {kpis.map(([label, value, color]: any) => (
            <div key={label} style={{ ...card, borderTop: `3px solid ${color}` }}><Text size="small">{label}</Text><div style={{ fontSize: 28, fontWeight: 900 }}>{value}</div></div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {tabBtn("products", t.tabs.products)}{tabBtn("low", `${t.tabs.low} (${all.filter(isLow).length})`)}
          {tabBtn("collections", t.tabs.collections)}{tabBtn("categories", t.tabs.categories)}{tabBtn("options", t.tabs.options)}{tabBtn("import", t.tabs.import)}
        </div>
        {(tab === "products" || tab === "low") && (
          <Container>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
              <Input placeholder={t.search} value={q} onChange={(e: any) => setQ(e.target.value)} style={{ flex: "1 1 260px" }} />
              <select style={selectStyle} value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t.status}>
                <option value="all">{t.status}: {t.all}</option><option value="published">{t.published}</option><option value="draft">{t.draft}</option>
              </select>
              <select style={selectStyle} value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t.category}>
                <option value="all">{t.category}: {t.all}</option>{cats.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select style={selectStyle} value={src} onChange={(e) => setSrc(e.target.value)} aria-label={t.source}>
                <option value="all">{t.source}: {t.all}</option>{sources.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <label style={{ display: "flex", gap: 6, alignItems: "center", cursor: "pointer" }}>
                <input type="checkbox" checked={lowOnly || tab === "low"} disabled={tab === "low"} onChange={(e) => setLowOnly(e.target.checked)} /> {t.lowOnly}
              </label>
              <Badge color="grey">{(tab === "low" ? filtered.filter(isLow) : filtered).length} / {all.length}</Badge>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12,
              border: "1px solid rgba(204,255,0,.45)", borderRadius: 14, padding: 10, background: "rgba(204,255,0,.06)" }}>
              <Button variant="secondary" onClick={() => setSelected(new Set(visibleList().slice(0, 120).map((p: any) => p.id)))}>{t.selectPage}</Button>
              <Button variant="secondary" onClick={() => setSelected(new Set(visibleList().map((p: any) => p.id)))}>{t.selectAllFiltered} ({visibleList().length})</Button>
              <Badge color={selected.size ? "green" : "grey"}>{selected.size} {t.selected}</Badge>
              {!!selected.size && (<>
                <Button disabled={!canEdit || bulkBusy} onClick={() => bulk("publish")}>{t.bulkPublish}</Button>
                <Button variant="secondary" disabled={!canEdit || bulkBusy} onClick={() => bulk("draft")}>{t.bulkDraft}</Button>
                <Button variant="secondary" onClick={exportSelected}>{t.bulkExport}</Button>
                <Button variant="secondary" disabled={!canEdit || bulkBusy}
                  style={{ color: "#e11d48", borderColor: "#e11d48" }}
                  onClick={() => setConfirmDelete(true)}>{t.bulkDelete}</Button>
                <Button variant="secondary" onClick={() => setSelected(new Set())}>{t.clearSel}</Button>
              </>)}
              {bulkMsg && <Text size="small">{bulkMsg}</Text>}
            </div>
            {confirmDelete && (
              <div style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,.65)",
                display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
                onClick={() => setConfirmDelete(false)}>
                <div style={{ ...card, maxWidth: 440, width: "100%", background: "var(--bg-base, #1a1a20)" }}
                  onClick={(e) => e.stopPropagation()}>
                  <Heading level="h2">{t.confirmDeleteTitle}</Heading>
                  <Text style={{ marginTop: 8 }}>{t.confirmDeleteText.replace("{n}", String(selected.size))}</Text>
                  <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
                    <Button disabled={bulkBusy} style={{ background: "#e11d48", color: "#fff" }}
                      onClick={() => bulk("delete")}>{t.confirmDelete} ({selected.size})</Button>
                    <Button variant="secondary" onClick={() => setConfirmDelete(false)}>{t.cancel}</Button>
                  </div>
                </div>
              </div>
            )}
            <div style={{ display: "grid", gap: 10 }}>
              {(tab === "low" ? filtered.filter(isLow) : filtered).slice(0, 120).map(productRow)}
              {!(tab === "low" ? filtered.filter(isLow) : filtered).length && <Text>{t.none}</Text>}
            </div>
          </Container>
        )}
        {tab === "import" && <StoreImportPanel lang={lang} />}
        {tab === "collections" && (
          <Container><div style={responsiveGrid(240)}>
            {grouped((p: any) => [p.collection || t.noCollection]).map(([name, count]) => (
              <div key={name} style={card}><Heading level="h3">{name}</Heading><Text>{count} {t.productsIn}</Text>
                <a href="/app/collections" style={{ textDecoration: "none" }}><Button variant="secondary">{t.manage}</Button></a></div>
            ))}
          </div></Container>
        )}
        {tab === "categories" && (
          <Container><div style={responsiveGrid(240)}>
            {grouped((p: any) => p.categories?.length ? p.categories : ["—"]).map(([name, count]) => (
              <div key={name} style={card}><Heading level="h3">{name}</Heading><Text>{count} {t.productsIn}</Text>
                <a href="/app/categories" style={{ textDecoration: "none" }}><Button variant="secondary">{t.manage}</Button></a></div>
            ))}
          </div></Container>
        )}
        {tab === "options" && (
          <Container><div style={responsiveGrid(240)}>
            {(() => { const m: Record<string, Set<string>> = {}; for (const p of all) for (const o of p.options || []) { m[o.title] = m[o.title] || new Set(); (o.values || []).forEach((v: string) => m[o.title].add(v)) }
              return Object.entries(m).sort().map(([name, vals]) => (
                <div key={name} style={card}><Heading level="h3">{name}</Heading><Text>{vals.size} {t.values}: {[...vals].slice(0, 12).join(" · ")}</Text>
                  <a href="/app/product-options" style={{ textDecoration: "none" }}><Button variant="secondary">{t.manage}</Button></a></div>
              )) })()}
          </div></Container>
        )}
      </>)}
    </div>
  )
}
