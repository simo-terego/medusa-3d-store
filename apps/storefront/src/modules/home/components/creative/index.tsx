import { cs } from "@lib/client-store"
import { listProducts } from "@lib/data/products"
import { getLocale } from "@lib/data/locale-actions"
import { getProductPrice } from "@lib/util/get-product-price"
import { isVariantInStock } from "@lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ProductPreview from "@modules/products/components/product-preview"
import {
  AddLookButton,
  DeliveryEstimator,
  FlashCountdown,
  RecentlyViewed,
  SizeFinder,
} from "./client"

/** Flash-deal end: NEXT_PUBLIC_FLASH_DEAL_END (ISO date) when Simo sets
 * it, otherwise the coming Sunday 23:59 local — always a real date. */
const flashEndsAt = () => {
  const env = process.env.NEXT_PUBLIC_FLASH_DEAL_END
  if (env && !Number.isNaN(Date.parse(env)) && Date.parse(env) > Date.now())
    return new Date(env).toISOString()
  const d = new Date()
  const add = (7 - d.getDay()) % 7 || 7
  d.setDate(d.getDate() + add)
  d.setHours(23, 59, 59, 0)
  return d.toISOString()
}

/**
 * Creative front additions (Simo 2026-12-21, "l front mazal tzid
 * tebde3"): flash deals with real discounts + countdown, shop-the-look
 * pairs, size finder, delivery estimator, recently viewed, photo
 * gallery. Real data only, one product fetch shared by all sections.
 */
export default async function CreativeSections({
  region,
}: {
  region: HttpTypes.StoreRegion
}) {
  const locale = await getLocale()
  const s = cs(locale)
  const {
    response: { products },
  } = await listProducts({
    regionId: region.id,
    queryParams: {
      limit: 200,
      fields:
        "title,handle,thumbnail,*images,+metadata,+categories.name,+categories.handle,+variants.title,*variants.calculated_price,+variants.inventory_quantity",
    } as any,
  })
  const all = (products ?? []).filter((p) => p.handle && p.thumbnail)

  // Flash deals: real price-list discounts only.
  const deals = all
    .map((p) => ({ p, price: getProductPrice({ product: p, locale }).cheapestPrice }))
    .filter(
      (x) =>
        x.price &&
        x.price.original_price_number > x.price.calculated_price_number
    )
    .sort(
      (a, b) =>
        Number(b.price!.percentage_diff ?? 0) -
        Number(a.price!.percentage_diff ?? 0)
    )
    .slice(0, 8)

  // Shop the look is WOMEN-ONLY (Simo 2026-12-21: "work only on
  // women"). The men's category/section stays in the store, but no
  // men's or ambiguous product may enter a look pack. Gender must be
  // confirmed by the handle, category or metadata, with no
  // conflicting men's signal; anything unclear is excluded.
  const genderOf = (p: (typeof all)[number]): "women" | "men" | null => {
    const handle = String(p.handle ?? "")
    const cats = (p.categories ?? [])
      .map((c: any) => `${c.handle ?? ""} ${c.name ?? ""}`)
      .join(" ")
    const meta = (p.metadata ?? {}) as Record<string, unknown>
    const metaText = [
      meta.gender,
      meta.audience,
      meta.source,
      meta.supplier,
    ]
      .filter(Boolean)
      .join(" ")
    const women =
      /^(stockdyali-|samara-women-|codoutfit-women-)/.test(handle) ||
      /women-|women-clothing|نسائية|femme|women/i.test(cats) ||
      /^(women|female|femme|نساء|نسائي)/i.test(metaText) ||
      /stock dyali/i.test(metaText)
    const men =
      /^(broxe-men-|azclassic-men-|codoutfit-men-)/.test(handle) ||
      /men-clothing|رجالية|homme|\bmen\b/i.test(cats) ||
      /^(men|male|homme|رجال|رجالي)/i.test(metaText) ||
      /broxe|azclassic/i.test(metaText)
    if (women === men) return null
    return women ? "women" : "men"
  }
  // Clearly women's garment groups only. Generic shirts/hoodies are
  // excluded as ambiguous (e.g. شوميز رويال, whose supplier photo
  // shows a man) unless the title itself says women's.
  const GROUPS = [
    /بيجام|pyjama/i,
    /ترنش|ترانش|مونطو|trench|manteau|coat/i,
    /أونسومبل|أوسومبل|سورفيت|سورڨيت|ensemble|survêtement/i,
    /غوب|robe|dress/i,
    /(شوميز|قمصان|chemise).*(نسائية|femme|women)|(نسائية|femme|women).*(شوميز|قمصان|chemise)/i,
  ]
  const candidates: { p: (typeof all)[number]; group: number }[] = []
  for (const p of all) {
    if (genderOf(p) !== "women") continue
    const gi = GROUPS.findIndex((re) => re.test(p.title))
    if (gi < 0) continue
    if (!(p.variants ?? []).some(isVariantInStock)) continue
    candidates.push({ p, group: gi })
  }
  // Pair two different women's groups, never reusing a product.
  const looks: [(typeof all)[number], (typeof all)[number]][] = []
  const usedInLook = new Set<string>()
  for (const a of candidates) {
    if (looks.length >= 3) break
    if (usedInLook.has(a.p.id)) continue
    const b = candidates.find(
      (c) => c.group !== a.group && !usedInLook.has(c.p.id) && c.p.id !== a.p.id
    )
    if (!b) continue
    usedInLook.add(a.p.id)
    usedInLook.add(b.p.id)
    looks.push([a.p, b.p])
  }
  const lookItem = (p: (typeof all)[number]) => {
    const price = getProductPrice({ product: p, locale }).cheapestPrice
    const variant = (p.variants ?? []).find(isVariantInStock)
    if (!price || !variant) return null
    return { p, price, variantId: variant.id }
  }

  // Gallery: second real photo of products that have one.
  const gallery = all
    .filter((p) => (p.images?.length ?? 0) > 1)
    .slice(0, 12)
    .map((p) => ({ handle: p.handle!, title: p.title, url: p.images![1].url }))

  return (
    <>
      {deals.length > 0 && (
        <section className="content-container py-8" data-testid="flash-deals">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-black text-[#f2f2f2]">{s.flash}</h2>
            <FlashCountdown endsAt={flashEndsAt()} currentLocale={locale} />
          </div>
          <ul className="grid grid-cols-2 gap-3 small:grid-cols-4">
            {deals.map(({ p, price }) => (
              <li key={p.id} className="relative">
                <span className="absolute start-3 top-3 z-20 rounded-full bg-[#ff4d6d] px-2 py-0.5 text-xs font-black text-white">
                  -{price!.percentage_diff}% {s.off}
                </span>
                <ProductPreview product={p} region={region} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <RecentlyViewed currentLocale={locale} />

      {looks.length > 0 && (
        <section className="content-container py-8" data-testid="shop-the-look">
          <h2 className="text-2xl font-black text-[#f2f2f2]">✨ {s.shopLook}</h2>
          <p className="mb-5 mt-1 text-[#a7a7b3]">{s.shopLookText}</p>
          <div className="grid gap-4 small:grid-cols-2 large:grid-cols-3">
            {looks.map(([a, b], i) => {
              const ia = lookItem(a)
              const ib = lookItem(b)
              if (!ia || !ib) return null
              const total = ia.price.calculated_price_number + ib.price.calculated_price_number
              return (
                <div key={i} className="rounded-3xl border border-[#30303a] bg-[#1a1a20] p-3">
                  <div className="grid grid-cols-2 gap-2">
                    {[ia, ib].map(({ p, price }) => (
                      <LocalizedClientLink key={p.id} href={`/products/${p.handle}`} className="group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.thumbnail!}
                          alt={p.title}
                          loading="lazy"
                          className="aspect-[4/5] w-full rounded-2xl object-cover transition group-hover:scale-[1.02]"
                        />
                        <div className="mt-1.5 line-clamp-1 text-sm font-bold text-[#f2f2f2]">{p.title}</div>
                        <div className="text-sm font-black text-[#ccff00]">{price.calculated_price}</div>
                      </LocalizedClientLink>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between px-1 font-black text-[#f2f2f2]">
                    <span>{s.total}</span>
                    <span className="text-[#ccff00]">
                      {total} {(locale || "ar").startsWith("fr") ? "DH" : (locale || "ar").startsWith("en") ? "MAD" : "د.م."}
                    </span>
                  </div>
                  <AddLookButton variantIds={[ia.variantId, ib.variantId]} currentLocale={locale} />
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="content-container grid gap-4 py-8 small:grid-cols-2" data-testid="size-delivery-tools">
        <SizeFinder currentLocale={locale} />
        <DeliveryEstimator currentLocale={locale} />
      </section>

      {gallery.length > 3 && (
        <section className="content-container py-8" data-testid="photo-gallery">
          <h2 className="text-2xl font-black text-[#f2f2f2]">📸 {s.gallery}</h2>
          <p className="mb-5 mt-1 text-[#a7a7b3]">{s.galleryText}</p>
          <div className="grid grid-cols-3 gap-2 small:grid-cols-6">
            {gallery.map((g) => (
              <LocalizedClientLink
                key={g.handle}
                href={`/products/${g.handle}`}
                className="group relative overflow-hidden rounded-2xl"
                aria-label={g.title}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={g.url}
                  alt={g.title}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition duration-300 group-hover:scale-110"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-6 text-[11px] font-bold text-white opacity-0 transition group-hover:opacity-100">
                  {g.title}
                </span>
              </LocalizedClientLink>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
