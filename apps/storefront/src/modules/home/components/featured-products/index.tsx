import { HttpTypes } from "@medusajs/types"
import { listProducts } from "@lib/data/products"
import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import ProductPreview from "@modules/products/components/product-preview"
import InteractiveLink from "@modules/common/components/interactive-link"
import { Text } from "@modules/common/components/ui"

/**
 * Homepage sections, women-only (Simo 2026-12-19): Stock Dyali women's
 * products grouped by subcategory (pyjamas, trenches & coats, sets &
 * tracksuits, dresses, shirts) + new arrivals. Men's products are draft
 * in the backend and filtered out here too. Empty sections are hidden.
 */
const GROUPS = [
  { key: "secShoes", handle: "women-pyjamas", match: /بيجام|pyjama/i },
  { key: "secTrench", handle: "women-trenches-coats", match: /ترنش|ترانش|مونطو|جاكيت|trench|manteau|coat|veste|jacket/i },
  { key: "secClothes", handle: "women-sets-tracksuits", match: /أونسومبل|أوسومبل|سورفيت|سورڨيت|هودي|ensemble|survêtement|tracksuit|hoodie|\bset\b/i },
  { key: "secWatch", handle: "women-dresses", match: /غوب|robe|dress/i },
  { key: "secChemises", handle: "women-shirts", match: /شوميز|قمصان|chemise|shirt/i },
] as const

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

  const women = (products ?? []).filter(
    (p) => p.thumbnail && p.handle?.startsWith("stockdyali-")
  )
  const inGroup = (p: (typeof women)[number], g: (typeof GROUPS)[number]) =>
    (p.categories ?? []).some((c: any) => c.handle === g.handle) ||
    g.match.test(p.title ?? "")
  const newest = [...women]
    .sort((a, b) => +new Date(b.created_at ?? 0) - +new Date(a.created_at ?? 0))
    .slice(0, 10)

  const sections = [
    { title: strings.secWomen, items: women.slice(0, 20), href: "/collections/stockdyali-women" },
    ...GROUPS.map((g) => ({
      title: strings[g.key],
      items: women.filter((p) => inGroup(p, g)),
      href: `/categories/${g.handle}`,
    })),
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
