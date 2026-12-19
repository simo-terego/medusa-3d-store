import { Modules, ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { noteCache } from "./node-power"

/**
 * Cached in-memory product index for instant search + recommendations.
 * Rebuilt at most every 60s; Node serves searches from RAM in <5ms.
 */
export type IndexedProduct = {
  id: string
  title: string
  handle: string
  thumbnail: string | null
  price_mad: number | null
  category_ids: string[]
  haystack: string
  free_shipping: boolean
  created_at: string
}

let cache: { at: number; items: IndexedProduct[] } | null = null
const TTL = 60_000

export async function getProductIndex(scope: any): Promise<IndexedProduct[]> {
  if (cache && Date.now() - cache.at < TTL) {
    noteCache(true)
    return cache.items
  }
  const productModule: any = scope.resolve(Modules.PRODUCT)
  const products = await productModule
    .listProducts({ status: "published" }, { take: 500, relations: ["categories"] })
    .catch(() => [])
  const priceByProduct: Record<string, number> = {}
  try {
    const query: any = scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "product",
      fields: ["id", "variants.prices.amount", "variants.prices.currency_code"],
      pagination: { take: 500 },
    })
    for (const prod of data || []) {
      const amounts = (prod.variants || []).flatMap((v: any) =>
        (v.prices || []).filter((x: any) => x.currency_code === "mad").map((x: any) => Number(x.amount))
      )
      if (amounts.length) priceByProduct[prod.id] = Math.min(...amounts)
    }
  } catch { /* prices optional */ }

  // Arabic title keywords -> French/English synonyms so search works in
  // every language even though titles are stored in Arabic.
  const SYNONYMS: [RegExp, string][] = [
    [/بيجام/, "pyjama pajama"],
    [/ترنش|معطف|مونطو/, "trench manteau coat"],
    [/قميص|قمصان|شوميز/, "chemise shirt"],
    [/سروال|سراويل|بنطلون/, "pantalon trousers"],
    [/شورت/, "short"],
    [/سويت|هودي/, "sweat hoodie"],
    [/جاكيت|جاكيطة|فيست/, "veste jacket"],
    [/فستان|غوب|كسوة/, "robe dress"],
    [/أونسومبل|اونسومبل|أنسمبل/, "ensemble set"],
    [/سورفيت|سيرفيت/, "survetement tracksuit"],
    [/بولو/, "polo"],
    [/تيشيرت|تيشرت/, "tshirt tee"],
    [/كارجو/, "cargo"],
    [/جينز/, "jean jeans denim"],
    [/تريكو|بولات|بولة/, "pull tricot knit"],
    [/صدري|جيلي/, "gilet vest"],
    [/تايغر/, "tigre tiger"],
    [/نسائي|نسائية/, "femme women"],
    [/رجالي|رجالية/, "homme men"],
    [/شتوي|شتوية/, "hiver winter"],
    [/صيفي|صيفية/, "ete summer"],
    [/كشمير|كاشمير/, "cachemire cashmere"],
    [/جلد/, "cuir leather"],
    [/كتان/, "lin linen"],
  ]
  const items: IndexedProduct[] = products.map((p: any) => {
    const m = p.metadata || {}
    const synonyms = SYNONYMS.filter(([re]) => re.test(p.title || "")).map(([, s]) => s).join(" ")
    const names = [p.title, m.name_fr, m.name_en, m.title_fr, m.title_en, p.handle?.replace(/-/g, " "), synonyms]
      .filter(Boolean)
      .join(" ")
    const cats = (p.categories || []).map((c: any) => c.name).join(" ")
    return {
      id: p.id,
      title: p.title,
      handle: p.handle,
      thumbnail: p.thumbnail || null,
      price_mad: priceByProduct[p.id] ?? null,
      category_ids: (p.categories || []).map((c: any) => c.id),
      haystack: `${names} ${cats} ${m.supplier || ""} ${m.source || ""}`,
      free_shipping: m.free_shipping === true || m.free_shipping === "true" || m.shipping_included === true,
      created_at: p.created_at,
    }
  })
  cache = { at: Date.now(), items }
  noteCache(false, items.length)
  return items
}
