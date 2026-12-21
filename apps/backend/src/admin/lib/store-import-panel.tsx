import { Badge, Button, Container, Heading, Input, Text } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { responsiveGrid } from "./full-width"

/**
 * استيراد من رابط متجر + تجسس خفيف (Simo 2026-12-21).
 * Public Shopify/WooCommerce product APIs only; imported products
 * land as drafts with their source link for review.
 */
const STR: Record<string, any> = {
  ar: {
    title: "استيراد من رابط متجر 🕵️", sub: "لصق رابط متجر Shopify ولا WooCommerce: كنقراو المنتجات العمومية، كنحللو المتجر، وكتختار شنو تستورد كمسودة.",
    placeholder: "https://store.example.com", analyze: "حلّل المتجر", analyzing: "كنحللو…",
    platform: "المنصة", count: "منتج", priceRange: "الأثمنة", avg: "المعدل", discounted: "فيهم تخفيض",
    oos: "ساليين من الستوك", categories: "التصنيفات", tags: "الوسوم", newest: "أحدث المنتجات",
    selectAll: "ختار الكل", importSel: "استورد المختار كمسودة", importing: "كنستوردو…",
    duplicate: "موجود أصلاً", variants: "مقاسات", error: "ما لقينا حتى API عمومي في هاد الرابط (Shopify /products.json ولا WooCommerce Store API).",
    rate: "المتجر حدّد الطلبات (429)، عاود من بعد شوية.", imported: "تستورد كمسودة ✓", failed: "فشل",
    note: "بيانات عمومية فقط — بلا مبيعات ولا زيارات مخترعة. راجع الثمن والصور قبل النشر.",
  },
  fr: {
    title: "Importer depuis un lien de boutique 🕵️", sub: "Collez un lien Shopify ou WooCommerce : produits publics, analyse de la boutique, import en brouillon.",
    placeholder: "https://store.example.com", analyze: "Analyser", analyzing: "Analyse…",
    platform: "Plateforme", count: "produits", priceRange: "Prix", avg: "Moyenne", discounted: "en promo",
    oos: "en rupture", categories: "Catégories", tags: "Tags", newest: "Nouveautés",
    selectAll: "Tout cocher", importSel: "Importer la sélection (brouillon)", importing: "Import…",
    duplicate: "Déjà présent", variants: "variantes", error: "Aucune API publique trouvée sur ce lien (Shopify /products.json ou WooCommerce Store API).",
    rate: "Boutique limitée (429), réessayez plus tard.", imported: "importés en brouillon ✓", failed: "échecs",
    note: "Données publiques uniquement — aucune vente ni trafic inventés. Vérifiez prix et photos avant publication.",
  },
  en: {
    title: "Import from a store link 🕵️", sub: "Paste a Shopify or WooCommerce link: public products, store analysis, import as drafts.",
    placeholder: "https://store.example.com", analyze: "Analyze store", analyzing: "Analyzing…",
    platform: "Platform", count: "products", priceRange: "Prices", avg: "Average", discounted: "discounted",
    oos: "out of stock", categories: "Categories", tags: "Tags", newest: "Newest products",
    selectAll: "Select all", importSel: "Import selected as drafts", importing: "Importing…",
    duplicate: "Already exists", variants: "variants", error: "No public API found on this link (Shopify /products.json or WooCommerce Store API).",
    rate: "Store rate-limited us (429), try again later.", imported: "imported as drafts ✓", failed: "failed",
    note: "Public data only — no invented sales or traffic. Review price and photos before publishing.",
  },
}

export const StoreImportPanel = ({ lang }: { lang: string }) => {
  const t = STR[lang] || STR.ar
  const [url, setUrl] = useState("")
  const [busy, setBusy] = useState<"" | "preview" | "import">("")
  const [err, setErr] = useState("")
  const [data, setData] = useState<any>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [result, setResult] = useState("")

  const call = async (body: any) => {
    const r = await fetch("/admin/store-import", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.message || String(r.status))
    return j
  }

  const analyze = async () => {
    setBusy("preview"); setErr(""); setResult(""); setData(null); setSelected(new Set())
    try {
      setData(await call({ action: "preview", url }))
    } catch (e: any) {
      setErr(e.message === "rate_limited" ? t.rate : t.error)
    } finally { setBusy("") }
  }

  const doImport = async () => {
    setBusy("import"); setErr("")
    try {
      const j = await call({ action: "import", url, external_ids: [...selected] })
      setResult(`${j.created.length} ${t.imported}${j.failed?.length ? ` · ${j.failed.length} ${t.failed}` : ""}`)
      setData((d: any) => d && {
        ...d,
        products: d.products.map((p: any) =>
          j.created.includes(p.import_handle) ? { ...p, duplicate: true } : p
        ),
      })
      setSelected(new Set())
    } catch (e: any) {
      setErr(e.message === "rate_limited" ? t.rate : t.error)
    } finally { setBusy("") }
  }

  const spy = data?.spy
  const card: React.CSSProperties = {
    border: "1px solid rgba(128,128,128,.25)", borderRadius: 14,
    padding: 14, background: "rgba(128,128,128,.06)",
  }
  const selectable = useMemo(
    () => (data?.products || []).filter((p: any) => !p.duplicate),
    [data]
  )

  return (
    <Container>
      <Heading level="h2">{t.title}</Heading>
      <Text size="small" style={{ opacity: 0.75 }}>{t.sub}</Text>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <Input
          placeholder={t.placeholder}
          value={url}
          onChange={(e: any) => setUrl(e.target.value)}
          dir="ltr"
          style={{ flex: "1 1 320px" }}
        />
        <Button onClick={analyze} disabled={!url.trim() || busy !== ""}>
          {busy === "preview" ? t.analyzing : t.analyze}
        </Button>
      </div>
      {err && <Text style={{ color: "#e11d48", marginTop: 10 }}>{err}</Text>}
      {result && <Text style={{ color: "#65a30d", fontWeight: 800, marginTop: 10 }}>{result}</Text>}

      {spy && (
        <>
          <div style={{ ...responsiveGrid(150), marginTop: 16 }}>
            {[
              [t.platform, data.platform === "shopify" ? "Shopify" : "WooCommerce"],
              [t.count, spy.product_count],
              [t.priceRange, spy.price_min != null ? `${spy.price_min} – ${spy.price_max} ${spy.currency}` : "—"],
              [t.avg, spy.price_avg != null ? `${spy.price_avg} ${spy.currency}` : "—"],
              [t.discounted, spy.discounted_count],
              [t.oos, spy.out_of_stock_count],
            ].map(([label, value]: any) => (
              <div key={label} style={{ ...card, borderTop: "3px solid #ccff00" }}>
                <Text size="small">{label}</Text>
                <div style={{ fontSize: 22, fontWeight: 900 }}>{value}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gap: 12, marginTop: 12 }} className="small:grid-cols-3">
            {[
              [t.categories, spy.categories],
              [t.tags, spy.tags],
            ].map(([label, items]: any) => (
              <div key={label} style={card}>
                <Heading level="h3">{label}</Heading>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {items.length
                    ? items.map((i: any) => (
                        <Badge key={i.name} color="grey">{i.name} · {i.count}</Badge>
                      ))
                    : <Text size="small">—</Text>}
                </div>
              </div>
            ))}
            <div style={card}>
              <Heading level="h3">{t.newest}</Heading>
              <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                {spy.newest.map((p: any) => (
                  <a key={p.url} href={p.url} target="_blank" rel="noreferrer" style={{ color: "inherit", fontSize: 13 }}>
                    {p.title} — <strong>{p.price}</strong>
                    <span style={{ opacity: 0.6 }}> · {String(p.created_at || "").slice(0, 10)}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
          <Text size="small" style={{ opacity: 0.65, marginTop: 10 }}>{t.note}</Text>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 16 }}>
            <Button
              variant="secondary"
              onClick={() => setSelected(new Set(selectable.map((p: any) => p.external_id)))}
            >
              {t.selectAll} ({selectable.length})
            </Button>
            <Button onClick={doImport} disabled={!selected.size || busy !== ""}>
              {busy === "import" ? t.importing : `${t.importSel} (${selected.size})`}
            </Button>
          </div>
          <div style={{ ...responsiveGrid(210), marginTop: 12 }}>
            {data.products.map((p: any) => {
              const checked = selected.has(p.external_id)
              return (
                <label
                  key={p.external_id}
                  style={{
                    ...card, cursor: p.duplicate ? "not-allowed" : "pointer",
                    opacity: p.duplicate ? 0.55 : 1,
                    outline: checked ? "2px solid #ccff00" : "none",
                  }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <input
                      type="checkbox"
                      disabled={p.duplicate}
                      checked={checked}
                      onChange={(e) =>
                        setSelected((s) => {
                          const n = new Set(s)
                          e.target.checked ? n.add(p.external_id) : n.delete(p.external_id)
                          return n
                        })
                      }
                    />
                    {p.images?.[0] && (
                      <img src={p.images[0]} alt={p.title} loading="lazy"
                        style={{ width: 56, height: 70, objectFit: "cover", borderRadius: 10 }} />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 13, lineHeight: 1.35 }}>{p.title}</div>
                      <div style={{ fontWeight: 900, color: "#65a30d" }}>
                        {p.price} {p.currency || spy.currency}
                        {p.compare_at && (
                          <s style={{ opacity: 0.55, marginInlineStart: 6, fontWeight: 600 }}>{p.compare_at}</s>
                        )}
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.7 }}>
                        {p.variants.length} {t.variants} · {p.images.length} 📷
                      </div>
                      {p.duplicate && <Badge color="orange">{t.duplicate}</Badge>}
                    </div>
                  </div>
                </label>
              )
            })}
          </div>
        </>
      )}
    </Container>
  )
}
