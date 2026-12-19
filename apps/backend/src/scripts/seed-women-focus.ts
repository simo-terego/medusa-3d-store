/**
 * Casa Jemla women-only focus (Simo, 2026-12-19): men's products are set
 * to DRAFT (never deleted, data kept for a possible later men's section),
 * non-women categories are deactivated, and the Stock Dyali women's
 * products get real subcategories (pyjamas / trenches & coats / sets &
 * tracksuits / dresses / shirts) under "ملابس نسائية" with fr/en names.
 * Idempotent. Run after seed-stockdyali-products.ts.
 *
 *   npx medusa exec ./src/scripts/seed-women-focus.ts
 */
import {
  createProductCategoriesWorkflow,
  updateProductCategoriesWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"

import { STOCKDYALI_PRODUCTS } from "./stockdyali-data"

const FR_LOCALE = "fr-FR"
const EN_LOCALE = "en-US"
const WOMEN_CATEGORY = "ملابس نسائية"

// Men's / non-women catalogue: draft, keep all data.
const MEN_HANDLES = [
  "moul-sbardila-baskets", // Moul Sbardila sneakers
  "broxe-polo",
  "broxe-survetement",
  "codoutfit-pack-3-hoodies",
  "codoutfit-pack-3-sweatshirts",
  "codoutfit-veste-stwd",
  "codoutfit-pack-3-jeans",
  "codoutfit-jean",
  "codoutfit-pack-4-chemises",
  "watch-gold-silver", // men's watch
  "simac-sabot-homme",
  // demo fashion leftovers, just in case any is still published
  "runner-x1", "air-flex", "street-low", "retro-high", "trail-grip",
  "court-white", "neon-pulse", "urban-knit", "oversize-hoodie",
  "graphic-tee", "cargo-pants", "denim-jacket", "bomber-jacket",
  "sweatshirt", "jogger", "street-cap",
]

const SUBCATEGORIES = [
  { name: "بيجامات نسائية", handle: "women-pyjamas", fr: "Pyjamas femme", en: "Women's pyjamas", match: /بيجام/ },
  { name: "ترنش ومعاطف", handle: "women-trenches-coats", fr: "Trenchs et manteaux", en: "Trenches and coats", match: /ترنش|ترانش|مونطو|جاكيت/ },
  { name: "أونسومبل وسورفيت", handle: "women-sets-tracksuits", fr: "Ensembles et survêtements", en: "Sets and tracksuits", match: /أونسومبل|أوسومبل|سورفيت|سورڨيت|هودي/ },
  { name: "فساتين", handle: "women-dresses", fr: "Robes", en: "Dresses", match: /غوب/ },
  { name: "قمصان نسائية", handle: "women-shirts", fr: "Chemises femme", en: "Women's shirts", match: /شوميز|قمصان/ },
]

export default async function seedWomenFocus({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const translationService: any = container.resolve(Modules.TRANSLATION)

  // 1. Draft men's products (keep data).
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "categories.id"],
  })
  const menPublished = products.filter(
    (p: any) => MEN_HANDLES.includes(p.handle) && p.status === "published"
  )
  if (menPublished.length) {
    await updateProductsWorkflow(container).run({
      input: {
        products: menPublished.map((p: any) => ({
          id: p.id,
          status: ProductStatus.DRAFT,
        })),
      } as any,
    })
    logger.info(
      `Drafted ${menPublished.length} men's product(s): ${menPublished
        .map((p: any) => p.handle)
        .join(", ")}`
    )
  }

  // 2. Women's subcategories under ملابس نسائية.
  let { data: categories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name", "handle", "is_active", "parent_category_id"],
  })
  const womenCat = categories.find((c: any) => c.name === WOMEN_CATEGORY)
  if (!womenCat) {
    logger.warn(`${WOMEN_CATEGORY} category missing; run seed-stockdyali-products first`)
    return
  }
  const missingSubs = SUBCATEGORIES.filter(
    (s) => !categories.some((c: any) => c.handle === s.handle)
  )
  if (missingSubs.length) {
    await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: missingSubs.map((s) => ({
          name: s.name,
          handle: s.handle,
          is_active: true,
          parent_category_id: womenCat.id,
        })),
      } as any,
    })
    ;({ data: categories } = await query.graph({
      entity: "product_category",
      fields: ["id", "name", "handle", "is_active", "parent_category_id"],
    }))
    logger.info(`Created ${missingSubs.length} women's subcategories`)
  }

  // 3. Only women's categories stay active in the storefront nav/footer.
  const womenHandles = new Set([
    womenCat.handle,
    ...SUBCATEGORIES.map((s) => s.handle),
    "men-clothing", // men's section added 2026-12-19 (BROXE via COD Outfit)
  ])
  for (const cat of categories as any[]) {
    const shouldBeActive =
      cat.id === womenCat.id || womenHandles.has(cat.handle)
    if (cat.is_active !== shouldBeActive) {
      await updateProductCategoriesWorkflow(container).run({
        input: {
          selector: { id: cat.id },
          update: { is_active: shouldBeActive },
        } as any,
      })
      logger.info(
        `${shouldBeActive ? "Activated" : "Deactivated"} category ${cat.name}`
      )
    }
  }

  // 4. Assign each Stock Dyali product to its subcategory (+ parent).
  const subIdFor = (nameAr: string) => {
    const sub = SUBCATEGORIES.find((s) => s.match.test(nameAr))
    return sub
      ? categories.find((c: any) => c.handle === sub.handle)?.id
      : undefined
  }
  const byHandle = new Map(products.map((p: any) => [p.handle, p]))
  const toAssign = STOCKDYALI_PRODUCTS.map((def) => {
    const product = byHandle.get(def.handle)
    const subId = subIdFor(def.name_ar)
    if (!product || !subId) return null
    const current = (product.categories ?? []).map((c: any) => c.id)
    const wanted = [womenCat.id, subId]
    if (wanted.every((id) => current.includes(id)) && current.length === wanted.length) {
      return null
    }
    return { id: product.id, category_ids: wanted }
  }).filter(Boolean)
  if (toAssign.length) {
    await updateProductsWorkflow(container).run({
      input: { products: toAssign } as any,
    })
    logger.info(`Assigned ${toAssign.length} women's product(s) to subcategories`)
  }

  // 5. fr/en subcategory names (pure language per locale).
  const upsert = async (id: string, locale: string, name: string) => {
    const rows = await translationService.listTranslations({
      reference: "product_category",
      reference_id: id,
      locale_code: locale,
    })
    if (rows.length) {
      await translationService.updateTranslations({
        id: rows[0].id,
        translations: { name },
      })
    } else {
      await translationService.createTranslations({
        reference: "product_category",
        reference_id: id,
        locale_code: locale,
        translations: { name },
      })
    }
  }
  for (const sub of SUBCATEGORIES) {
    const cat = categories.find((c: any) => c.handle === sub.handle)
    if (!cat) continue
    await upsert(cat.id, FR_LOCALE, sub.fr)
    await upsert(cat.id, EN_LOCALE, sub.en)
  }

  const { data: published } = await query.graph({
    entity: "product",
    fields: ["handle", "status"],
    filters: { status: "published" },
  })
  logger.info(
    `Done: ${published.length} published product(s), all women's: ${published.every(
      (p: any) => p.handle?.startsWith("stockdyali-")
    )}`
  )
}
