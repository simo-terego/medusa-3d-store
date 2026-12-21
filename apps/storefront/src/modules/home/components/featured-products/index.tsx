import { HttpTypes } from "@medusajs/types"
import { listProducts } from "@lib/data/products"
import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import ProductPreview from "@modules/products/components/product-preview"
import InteractiveLink from "@modules/common/components/interactive-link"
import { Text } from "@modules/common/components/ui"

/**
 * Homepage sections (Simo 2026-12-19, redo): every product appears
 * ONCE only across the whole homepage. A shared `used` set allocates
 * distinct products to each section, max 10 per section (2 rows).
 * Empty sections are hidden.
 */
const WOMEN_GROUPS = [
  { key: "secShoes", handle: "women-pyjamas", match: /بيجام|pyjama/i },
  { key: "secTrench", handle: "women-trenches-coats", match: /ترنش|ترانش|مونطو|جاكيت|trench|manteau|coat|veste|jacket/i },
  { key: "secClothes", handle: "women-sets-tracksuits", match: /أونسومبل|أوسومبل|سورفيت|سورڨيت|هودي|ensemble|survêtement|tracksuit|hoodie|\bset\b/i },
  { key: "secWatch", handle: "women-dresses", match: /غوب|robe|dress/i },
  { key: "secChemises", handle: "women-shirts", match: /شوميز|قمصان|chemise|shirt/i },
] as const

const MEN_GROUPS = [
  {
    key: "secMenPants",
    href: "/categories/men-clothing",
    match: /سروال|سراويل|جينز|شورط|كارغو|pantalon|jean|short|cargo|jogging|baggy|chino|pantacourt/i,
  },
  {
    key: "secMenShirts",
    href: "/categories/men-clothing",
    match: /قميص|قمصان|بولو|تيشيرت|chemise|polo|t-?shirt|te-?shirt/i,
  },
  {
    key: "secMenSets",
    href: "/categories/men-clothing",
    match: /أونسومبل|سيرفيت|سويت|هودي|جاكيطة|صدري|تريكو|ensemble|survêtement|sweat|hoodie|jacket|gilet|tricot|pull/i,
  },
] as const

const SECTION_LIMIT = 10

/** Deterministic spread so main sections mix categories, stable per render. */
const spread = <T extends { handle?: string | null }>(items: T[]): T[] =>
  [...items].sort((a, b) => {
    const hash = (s: string) =>
      [...s].reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) % 9973, 7)
    return hash(a.handle ?? "") - hash(b.handle ?? "")
  })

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
      limit: 200,
      fields:
        "title,handle,thumbnail,created_at,*images,*categories,*collection,+metadata,+variants.title,*variants.calculated_price,+variants.inventory_quantity",
    } as any,
  })

  const all = (products ?? []).filter((p) => p.thumbnail)
  const women = all.filter(
    (p) =>
      p.handle?.startsWith("stockdyali-") ||
      p.handle?.startsWith("samara-women-") ||
      p.handle?.startsWith("codoutfit-women-")
  )
  const men = all.filter(
    (p) =>
      p.handle?.startsWith("broxe-men-") ||
      p.handle?.startsWith("azclassic-men-") ||
      p.handle?.startsWith("codoutfit-men-")
  )

  // One shared allocator: a product taken by a section can never
  // appear again in any later section.
  const used = new Set<string>()
  const take = <T extends { id: string }>(pool: T[], limit = SECTION_LIMIT) => {
    const picked: T[] = []
    for (const item of pool) {
      if (picked.length >= limit) break
      if (used.has(item.id)) continue
      used.add(item.id)
      picked.push(item)
    }
    return picked
  }
  const inWomenGroup = (
    p: (typeof women)[number],
    g: (typeof WOMEN_GROUPS)[number]
  ) =>
    (p.categories ?? []).some((c: any) => c.handle === g.handle) ||
    g.match.test(p.title ?? "")

  const newestPool = [...women, ...men].sort(
    (a, b) => +new Date(b.created_at ?? 0) - +new Date(a.created_at ?? 0)
  )

  const sections = [
    {
      title: strings.secWomen,
      items: take(spread(women)),
      href: "/collections/stockdyali-women",
    },
    {
      title: strings.secMen,
      items: take(spread(men)),
      href: "/categories/men-clothing",
    },
    ...WOMEN_GROUPS.map((g) => ({
      title: strings[g.key],
      items: take(women.filter((p) => inWomenGroup(p, g))),
      href: `/categories/${g.handle}`,
    })),
    ...MEN_GROUPS.map((g) => ({
      title: strings[g.key],
      items: take(men.filter((p) => g.match.test(p.title ?? ""))),
      href: g.href,
    })),
    { title: strings.secNew, items: take(newestPool), href: "/store" },
    // Anything still unused gets one last distinct section, never a repeat.
    {
      title: strings.bestSellers,
      items: take(spread([...women, ...men])),
      href: "/store",
    },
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
