import { HttpTypes } from "@medusajs/types"
import { listProducts } from "@lib/data/products"
import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import ProductPreview from "@modules/products/components/product-preview"
import InteractiveLink from "@modules/common/components/interactive-link"
import { Text } from "@modules/common/components/ui"

/**
 * Homepage sections assigned from real published products only:
 * Stock Dyali women (free shipping), clothes, sneakers, watches, new.
 * Empty sections are hidden; demo products never show.
 */
const REAL_PREFIXES = ["stockdyali-", "moul-sbardila", "broxe-", "codoutfit-", "ktof-", "simac-"]

export default async function FeaturedProducts({
  region,
}: {
  collections?: HttpTypes.StoreCollection[]
  region: HttpTypes.StoreRegion
}) {
  const strings = t(await getLocale())
  const {
    response: { products },
  } = await listProducts({
    regionId: region.id,
    queryParams: {
      limit: 100,
      fields:
        "title,handle,thumbnail,created_at,*images,*categories,*collection,+metadata,*variants.calculated_price,+variants.inventory_quantity",
    } as any,
  })

  const real = (products ?? []).filter(
    (p) =>
      p.thumbnail &&
      (REAL_PREFIXES.some((pre) => p.handle?.startsWith(pre)) ||
        (p.metadata as any)?.free_shipping === "true" ||
        /watch|montre/i.test(p.handle ?? ""))
  )
  const women = real.filter((p) => p.handle?.startsWith("stockdyali-"))
  const shoes = real.filter(
    (p) => !women.includes(p) && /sbardila|basket|sneaker|simac/i.test(p.handle ?? "")
  )
  const watches = real.filter(
    (p) => !women.includes(p) && !shoes.includes(p) && /watch|montre/i.test(p.handle ?? "")
  )
  const clothes = real.filter(
    (p) => !women.includes(p) && !shoes.includes(p) && !watches.includes(p)
  )
  const newest = [...real]
    .sort((a, b) => +new Date(b.created_at ?? 0) - +new Date(a.created_at ?? 0))
    .slice(0, 10)

  const sections = [
    { title: strings.secWomen, items: women.slice(0, 20), href: "/collections/stockdyali-women" },
    { title: strings.secClothes, items: clothes, href: "/store" },
    { title: strings.secShoes, items: shoes, href: "/store" },
    { title: strings.secWatch, items: watches, href: "/store" },
    { title: strings.secNew, items: newest, href: "/store" },
  ].filter((s) => s.items.length > 0)

  return (
    <>
      {sections.map((section) => (
        <li key={section.title}>
          <div className="content-container py-8 small:py-12">
            <div className="flex justify-between mb-4">
              <Text className="txt-xlarge">{section.title}</Text>
              <InteractiveLink href={section.href}>{strings.viewAll}</InteractiveLink>
            </div>
            <ul className="grid grid-cols-2 xsmall:grid-cols-3 small:grid-cols-4 medium:grid-cols-5 gap-x-3 gap-y-6 small:gap-x-4 small:gap-y-8">
              {section.items.map((product) => (
                <li key={product.id}>
                  <ProductPreview product={product} region={region} isFeatured />
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </>
  )
}
