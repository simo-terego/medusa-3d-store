/**
 * Import from a public Shopify / WooCommerce store link (Simo
 * 2026-12-21) + "spy lite" analysis of the same public data.
 * Public product APIs only: Shopify /products.json and WooCommerce
 * Store API /wp-json/wc/store/v1/products. No auth bypass, no
 * scraping of protected pages, capped pages, polite user agent,
 * stops on 429. Private/local hosts are refused (SSRF guard).
 */
export type ImportedProduct = {
  external_id: string
  title: string
  handle: string
  description: string
  images: string[]
  price: number
  compare_at: number | null
  currency: string
  variants: { title: string; price: number; sku: string; available: boolean }[]
  tags: string[]
  categories: string[]
  created_at: string | null
  url: string
}

const UA = "LAMSA-store-import/1.0 (public product API; contact: store owner)"
const MAX_PAGES = 4

const isPrivateHost = (host: string) => {
  const h = host.toLowerCase()
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return true
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])]
    if (a === 10 || a === 127 || a === 0) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 169 && b === 254) return true
  }
  if (h.includes(":")) return true // raw IPv6 literal
  return false
}

export const parseStoreUrl = (raw: string) => {
  let u: URL
  try {
    u = new URL(String(raw || "").trim())
  } catch {
    throw new Error("invalid_url")
  }
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("invalid_url")
  if (isPrivateHost(u.hostname)) throw new Error("private_host_refused")
  return `${u.protocol}//${u.host}`
}

const fetchJson = async (url: string) => {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20000)
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "application/json" },
      signal: ctrl.signal,
      redirect: "follow",
    })
    if (r.status === 429) {
      // One polite retry after a pause, then stop (respect the limit).
      await new Promise((res) => setTimeout(res, 2500))
      const r2 = await fetch(url, {
        headers: { "user-agent": UA, accept: "application/json" },
        signal: ctrl.signal,
        redirect: "follow",
      })
      if (r2.status === 429) throw new Error("rate_limited")
      if (!r2.ok) return null
      const text2 = await r2.text()
      if (text2.length > 8_000_000) throw new Error("response_too_large")
      try { return JSON.parse(text2) } catch { return null }
    }
    if (!r.ok) return null
    const text = await r.text()
    if (text.length > 8_000_000) throw new Error("response_too_large")
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  } finally {
    clearTimeout(timer)
  }
}

const stripHtml = (html: string) =>
  String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000)

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "product"

async function fetchShopify(origin: string): Promise<ImportedProduct[] | null> {
  const out: ImportedProduct[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await fetchJson(`${origin}/products.json?limit=250&page=${page}`)
    const products = data?.products
    if (!Array.isArray(products)) return page === 1 ? null : out
    for (const p of products) {
      const variants = (p.variants || []).map((v: any) => ({
        title: String(v.title || "Default"),
        price: Number(v.price) || 0,
        sku: String(v.sku || ""),
        available: v.available !== false,
      }))
      const prices = variants.map((v: any) => v.price).filter((n: number) => n > 0)
      const compare = Math.max(
        0,
        ...(p.variants || []).map((v: any) => Number(v.compare_at_price) || 0)
      )
      out.push({
        external_id: String(p.id),
        title: String(p.title || ""),
        handle: slug(String(p.handle || p.title || "")),
        description: stripHtml(p.body_html || ""),
        images: (p.images || []).map((i: any) => i.src).filter(Boolean).slice(0, 10),
        price: prices.length ? Math.min(...prices) : 0,
        compare_at: compare > (prices.length ? Math.min(...prices) : 0) ? compare : null,
        currency: "",
        variants: variants.slice(0, 30),
        tags: Array.isArray(p.tags) ? p.tags : String(p.tags || "").split(",").map((t: string) => t.trim()).filter(Boolean),
        categories: p.product_type ? [String(p.product_type)] : [],
        created_at: p.created_at || p.published_at || null,
        url: `${origin}/products/${p.handle}`,
      })
    }
    if (products.length < 250) break
    await new Promise((res) => setTimeout(res, 600))
  }
  return out.length ? out : null
}

async function fetchWoo(origin: string): Promise<ImportedProduct[] | null> {
  const out: ImportedProduct[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await fetchJson(
      `${origin}/wp-json/wc/store/v1/products?per_page=100&page=${page}`
    )
    if (!Array.isArray(data)) return page === 1 ? null : out
    for (const p of data) {
      const minor = Number(p.prices?.currency_minor_unit ?? 2)
      const div = Math.pow(10, minor)
      const price = (Number(p.prices?.price) || 0) / div
      const regular = (Number(p.prices?.regular_price) || 0) / div
      const variants =
        Array.isArray(p.variations) && p.variations.length
          ? p.variations.map((v: any) => ({
              title: (v.attributes || []).map((a: any) => a.value).join(" / ") || "Default",
              price,
              sku: String(p.sku || ""),
              available: p.is_in_stock !== false,
            }))
          : [
              {
                title: "Default",
                price,
                sku: String(p.sku || ""),
                available: p.is_in_stock !== false,
              },
            ]
      out.push({
        external_id: String(p.id),
        title: String(p.name || ""),
        handle: slug(String(p.slug || p.name || "")),
        description: stripHtml(p.short_description || p.description || ""),
        images: (p.images || []).map((i: any) => i.src).filter(Boolean).slice(0, 10),
        price,
        compare_at: regular > price ? regular : null,
        currency: String(p.prices?.currency_code || ""),
        variants: variants.slice(0, 30),
        tags: (p.tags || []).map((t: any) => t.name).filter(Boolean),
        categories: (p.categories || []).map((c: any) => c.name).filter(Boolean),
        created_at: p.date_created || null,
        url: String(p.permalink || origin),
      })
    }
    if (data.length < 100) break
    await new Promise((res) => setTimeout(res, 600))
  }
  return out.length ? out : null
}

export async function fetchStoreProducts(rawUrl: string) {
  const origin = parseStoreUrl(rawUrl)
  const shopify = await fetchShopify(origin)
  if (shopify) return { origin, platform: "shopify" as const, products: shopify }
  const woo = await fetchWoo(origin)
  if (woo) return { origin, platform: "woocommerce" as const, products: woo }
  throw new Error("no_public_api_found")
}

/** Spy lite: facts from the public catalogue only. */
export function spyStats(products: ImportedProduct[]) {
  const prices = products.map((p) => p.price).filter((n) => n > 0)
  const count = (items: string[]) => {
    const m = new Map<string, number>()
    for (const i of items) if (i) m.set(i, (m.get(i) || 0) + 1)
    return [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([name, n]) => ({ name, count: n }))
  }
  const newest = [...products]
    .filter((p) => p.created_at)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, 5)
    .map((p) => ({ title: p.title, created_at: p.created_at, price: p.price, url: p.url }))
  return {
    product_count: products.length,
    price_min: prices.length ? Math.min(...prices) : null,
    price_max: prices.length ? Math.max(...prices) : null,
    price_avg: prices.length
      ? Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100
      : null,
    currency: products.find((p) => p.currency)?.currency || "",
    discounted_count: products.filter((p) => p.compare_at).length,
    out_of_stock_count: products.filter(
      (p) => p.variants.length && p.variants.every((v) => !v.available)
    ).length,
    categories: count(products.flatMap((p) => p.categories)),
    tags: count(products.flatMap((p) => p.tags)),
    newest,
  }
}

export const importHandle = (origin: string, handle: string) => {
  const host = new URL(origin).hostname.replace(/^www\./, "").split(".")[0]
  return slug(`imp-${host}-${handle}`).slice(0, 100)
}
