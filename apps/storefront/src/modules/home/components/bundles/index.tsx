import { BUNDLE_PAIRS } from "@lib/cod"
import { listProducts } from "@lib/data/products"
import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import { getProductPrice } from "@lib/util/get-product-price"
import { isVariantInStock } from "@lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import BundleCard, { BundleItem } from "./bundle-card"

/** Bundle pairs section (Simo 2026-12-21): women best pairs, -30 MAD. */
export default async function Bundles({
  region,
}: {
  region: HttpTypes.StoreRegion
}) {
  const locale = await getLocale()
  const s = t(locale)
  const handles = BUNDLE_PAIRS.flat()
  const {
    response: { products },
  } = await listProducts({
    regionId: region.id,
    queryParams: {
      limit: 200,
      fields:
        "title,handle,thumbnail,*images,+metadata,+variants.title,*variants.calculated_price,+variants.inventory_quantity",
    } as any,
  })
  const byHandle = new Map(
    (products ?? [])
      .filter((p) => p.handle && handles.includes(p.handle))
      .map((p) => [p.handle!, p])
  )
  const toItem = (handle: string): BundleItem | null => {
    const p = byHandle.get(handle)
    if (!p) return null
    const { cheapestPrice } = getProductPrice({ product: p, locale })
    if (!cheapestPrice) return null
    return {
      title: p.title,
      handle,
      thumbnail: p.thumbnail,
      price: cheapestPrice.calculated_price_number,
      variants: (p.variants ?? []).map((v) => ({
        id: v.id,
        title: v.title ?? "",
        inStock: isVariantInStock(v as any),
      })),
    }
  }
  const pairs = BUNDLE_PAIRS.map(
    ([a, b]) => [toItem(a), toItem(b)] as [BundleItem | null, BundleItem | null]
  ).filter(
    (pair): pair is [BundleItem, BundleItem] => Boolean(pair[0] && pair[1])
  )
  if (!pairs.length) return null
  return (
    <section className="content-container py-8" data-testid="bundles-section">
      <h2 className="text-2xl font-black text-[#f2f2f2]">{s.bundlesTitle}</h2>
      <p className="text-[#a7a7b3] mt-1 mb-5">{s.bundlesText}</p>
      <div className="grid gap-4 small:grid-cols-2 large:grid-cols-3">
        {pairs.map((pair, i) => (
          <BundleCard key={i} items={pair} currentLocale={locale} />
        ))}
      </div>
    </section>
  )
}
