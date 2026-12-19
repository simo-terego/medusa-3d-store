/**
 * Extra affiliate products via COD Outfit (Simo, 2026-12-19): AZClassic
 * men's, Samara women's, COD Outfit women's dress. Customer prices;
 * cost/benefit in admin metadata only. Delivery included in price
 * (benefit net of confirmation + delivery, Simo 2026-12-19):
 * shipping 0 + free-shipping badge, like Stock Dyali. force_draft products (out of stock / photo mismatch) stay draft.
 * Idempotent.
 *
 *   npx medusa exec ./src/scripts/seed-affiliate-extra.ts
 */
import {
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  updateProductCategoriesWorkflow,
  updateProductOptionsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"

import { AFFILIATE_EXTRA_PRODUCTS } from "./affiliate-extra-data"

const FR_LOCALE = "fr-FR"
const EN_LOCALE = "en-US"
const MIN_PHOTOS_TO_PUBLISH = 3
const CATEGORIES = {
  men: { name: "ملابس رجالية", handle: "men-clothing", fr: "Mode homme", en: "Men's clothing", sizeOption: "مقاس رجالي ملابس" },
  women: { name: "ملابس نسائية", handle: "women-clothing", fr: "Mode femme", en: "Women's clothing", sizeOption: "مقاس نسائي ملابس" },
} as const

export default async function seedAffiliateExtra({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const translationService: any = container.resolve(Modules.TRANSLATION)

  const { data: salesChannels } = await query.graph({ entity: "sales_channel", fields: ["id"] })
  const { data: shippingProfiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  const { data: stockLocations } = await query.graph({ entity: "stock_location", fields: ["id"] })
  if (!salesChannels[0] || !shippingProfiles[0]) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Run the initial seed first.")
  }

  // Categories (men/women), created if missing, kept active.
  let { data: categories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name", "handle", "is_active"],
  })
  for (const cat of Object.values(CATEGORIES)) {
    if (!categories.some((c: any) => c.name === cat.name)) {
      await createProductCategoriesWorkflow(container).run({
        input: { product_categories: [{ name: cat.name, handle: cat.handle, is_active: true }] },
      })
    }
  }
  ;({ data: categories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name", "handle", "is_active"],
  }))
  const categoryIdFor = (gender: string) =>
    categories.find((c: any) => c.name === CATEGORIES[gender as keyof typeof CATEGORIES].name)!.id
  for (const cat of Object.values(CATEGORIES)) {
    const row = categories.find((c: any) => c.name === cat.name)
    if (row && !row.is_active) {
      await updateProductCategoriesWorkflow(container).run({
        input: { selector: { id: row.id }, update: { is_active: true } } as any,
      })
    }
  }

  // Shared size options per gender.
  let { data: options } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.value"],
    filters: { is_exclusive: false },
  })
  for (const cat of Object.values(CATEGORIES)) {
    if (!options.some((o: any) => o.title === cat.sizeOption)) {
      await createProductOptionsWorkflow(container).run({
        input: {
          product_options: [
            { title: cat.sizeOption, values: ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"] },
          ],
        },
      })
    }
  }
  ;({ data: options } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.value"],
    filters: { is_exclusive: false },
  }))
  // Ensure every size value exists (e.g. 5XL added later).
  const ALL_SIZES = ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "38", "40", "42", "44", "46", "48", "50", "52"]
  for (const cat of Object.values(CATEGORIES)) {
    const opt = options.find((o: any) => o.title === cat.sizeOption)
    const have = new Set((opt?.values ?? []).map((v: any) => v.value))
    if (opt && ALL_SIZES.some((size) => !have.has(size))) {
      await updateProductOptionsWorkflow(container).run({
        input: { selector: { id: opt.id }, update: { values: ALL_SIZES } } as any,
      })
    }
  }
  const sizeOptionIdFor = (gender: string) =>
    options.find(
      (o: any) => o.title === CATEGORIES[gender as keyof typeof CATEGORIES].sizeOption
    )!.id

  const metadataFor = (p: (typeof AFFILIATE_EXTRA_PRODUCTS)[number]) => ({
    supplier: p.supplier,
    affiliate_platform: "COD Outfit",
    affiliate_sku: p.sku,
    cost_mad: String(p.cost_mad),
    benefit_mad: String(p.benefit_mad),
    commission_mad: String(p.benefit_mad),
    delivery_included_in_price: "true",
    free_shipping: "true",
    shipping_included: "true",
    commission_note: "Delivery included in price: benefit is net of confirmation + delivery fees, shipping 0",
    ...(p.colors ? { colors: p.colors } : {}),
    ...(p.force_draft ? { draft_reason: p.photos.length ? "out of stock at supplier" : "Drive photos mismatch, awaiting correct photos" } : {}),
    source_url: "https://sell.codoutfit.ma",
    ...(p.drive_folder_id ? { drive_folder_id: p.drive_folder_id } : {}),
    ...(p.drive_video_id ? { drive_video_id: p.drive_video_id } : {}),
  })
  const statusFor = (p: (typeof AFFILIATE_EXTRA_PRODUCTS)[number]) =>
    !p.force_draft && p.photos.length >= MIN_PHOTOS_TO_PUBLISH
      ? ProductStatus.PUBLISHED
      : ProductStatus.DRAFT

  const { data: existing } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "thumbnail", "images.url", "metadata", "categories.id"],
  })
  const byHandle = new Map(existing.map((p: any) => [p.handle, p]))
  const missing = AFFILIATE_EXTRA_PRODUCTS.filter((p) => !byHandle.has(p.handle))

  if (missing.length) {
    await createProductsWorkflow(container).run({
      input: {
        products: missing.map((p) => ({
          title: p.name_ar,
          handle: p.handle,
          description: p.description_ar,
          thumbnail: p.photos[0],
          images: p.photos.map((url) => ({ url })),
          category_ids: [categoryIdFor(p.gender)],
          weight: 500,
          status: statusFor(p),
          shipping_profile_id: shippingProfiles[0].id,
          metadata: metadataFor(p),
          options: [{ id: sizeOptionIdFor(p.gender) }],
          variants: p.sizes.map((size) => ({
            title: size,
            sku: `${p.sku}-${size}`,
            options: { [CATEGORIES[p.gender as keyof typeof CATEGORIES].sizeOption]: size },
            prices: [{ amount: p.price_mad, currency_code: "mad" }],
          })),
          sales_channels: [{ id: salesChannels[0].id }],
        })) as any,
      },
    })
    logger.info(`Created ${missing.length} affiliate extra product(s)`)
  }

  const { data: all } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "thumbnail", "images.url", "metadata", "categories.id"],
  })
  const toSync = AFFILIATE_EXTRA_PRODUCTS.map((def) => {
    const product = all.find((p: any) => p.handle === def.handle)
    if (!product) return null
    const wanted = statusFor(def)
    const meta = metadataFor(def)
    const metaChanged = Object.entries(meta).some(([k, v]) => product.metadata?.[k] !== v)
    if (
      product.status === wanted &&
      product.thumbnail === def.photos[0] &&
      (product.images?.length ?? 0) === def.photos.length &&
      !metaChanged
    ) {
      return null
    }
    return {
      id: product.id,
      title: def.name_ar,
      description: def.description_ar,
      thumbnail: def.photos[0],
      images: def.photos.map((url) => ({ url })),
      status: wanted,
      category_ids: Array.from(
        new Set([categoryIdFor(def.gender), ...(product.categories ?? []).map((c: any) => c.id)])
      ),
      metadata: { ...(product.metadata ?? {}), ...meta },
    }
  }).filter(Boolean)
  if (toSync.length) {
    await updateProductsWorkflow(container).run({ input: { products: toSync } as any })
    logger.info(`Synced ${toSync.length} affiliate extra product(s)`)
  }

  if (stockLocations[0]) {
    const { data: inventoryItems } = await query.graph({
      entity: "inventory_item",
      fields: ["id", "location_levels.location_id"],
    })
    const withoutLevel = inventoryItems.filter((item: any) => !item.location_levels?.length)
    if (withoutLevel.length) {
      await createInventoryLevelsWorkflow(container).run({
        input: {
          inventory_levels: withoutLevel.map((item: any) => ({
            inventory_item_id: item.id,
            location_id: stockLocations[0].id,
            stocked_quantity: 50,
          })),
        },
      })
      logger.info(`Stocked ${withoutLevel.length} inventory item(s) x50`)
    }
  }

  const upsert = async (reference: string, id: string, locale: string, translations: any) => {
    const rows = await translationService.listTranslations({
      reference, reference_id: id, locale_code: locale,
    })
    if (rows.length) await translationService.updateTranslations({ id: rows[0].id, translations })
    else await translationService.createTranslations({ reference, reference_id: id, locale_code: locale, translations })
  }
  for (const def of AFFILIATE_EXTRA_PRODUCTS as any[]) {
    const product = all.find((p: any) => p.handle === def.handle)
    if (!product) continue
    await upsert("product", product.id, FR_LOCALE, { title: def.name_fr, description: def.description_fr })
    await upsert("product", product.id, EN_LOCALE, { title: def.name_en, description: def.description_en })
  }
  for (const cat of Object.values(CATEGORIES)) {
    await upsert("product_category", categoryIdFor(cat === CATEGORIES.men ? "men" : "women"), FR_LOCALE, { name: cat.fr })
    await upsert("product_category", categoryIdFor(cat === CATEGORIES.men ? "men" : "women"), EN_LOCALE, { name: cat.en })
  }

  const published = AFFILIATE_EXTRA_PRODUCTS.filter(
    (p) => statusFor(p) === ProductStatus.PUBLISHED
  ).length
  logger.info(
    `Done: ${AFFILIATE_EXTRA_PRODUCTS.length} affiliate extra products (${published} published, ${AFFILIATE_EXTRA_PRODUCTS.length - published} draft)`
  )
}
