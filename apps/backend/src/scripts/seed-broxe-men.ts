/**
 * BROXE men's section via COD Outfit (Simo, 2026-12-19): women's store
 * stays main, men's section added with these 5 products. Prices are the
 * customer recommended prices; cost/benefit live in admin metadata only.
 * Delivery included in price (benefit net of fees, Simo 2026-12-19):
 * shipping 0 + free-shipping badge, like Stock Dyali. Publish only >=3 verified real Drive photos.
 * Idempotent.
 *
 *   npx medusa exec ./src/scripts/seed-broxe-men.ts
 */
import {
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  updateProductCategoriesWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"

import { BROXE_PRODUCTS } from "./broxe-data"

const FR_LOCALE = "fr-FR"
const EN_LOCALE = "en-US"
const COLLECTION_HANDLE = "broxe-men"
const COLLECTION_TITLE = "ملابس رجالية"
const CATEGORY = "ملابس رجالية"
const CATEGORY_HANDLE = "men-clothing"
const SIZE_OPTION = "مقاس رجالي ملابس"
const MIN_PHOTOS_TO_PUBLISH = 3

export default async function seedBroxeMen({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const translationService: any = container.resolve(Modules.TRANSLATION)

  const { data: salesChannels } = await query.graph({
    entity: "sales_channel",
    fields: ["id"],
  })
  const { data: shippingProfiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  })
  const { data: stockLocations } = await query.graph({
    entity: "stock_location",
    fields: ["id"],
  })
  if (!salesChannels[0] || !shippingProfiles[0]) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Run the initial seed first."
    )
  }

  let { data: categories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name", "handle", "is_active"],
  })
  if (!categories.some((c: any) => c.name === CATEGORY)) {
    await createProductCategoriesWorkflow(container).run({
      input: { product_categories: [{ name: CATEGORY, handle: CATEGORY_HANDLE, is_active: true }] },
    })
    ;({ data: categories } = await query.graph({
      entity: "product_category",
      fields: ["id", "name"],
    }))
  }
  const menCat = categories.find((c: any) => c.name === CATEGORY)!
  const categoryId = menCat.id
  if (!menCat.is_active || menCat.handle !== CATEGORY_HANDLE) {
    await updateProductCategoriesWorkflow(container).run({
      input: { selector: { id: categoryId }, update: { is_active: true, handle: CATEGORY_HANDLE } } as any,
    })
  }

  // English as third storefront language.
  try {
    const storeService: any = container.resolve(Modules.STORE)
    const stores = await storeService.listStores()
    const locales = stores[0]?.supported_locales ?? []
    if (stores[0] && !locales.some((l: any) => l.locale_code === EN_LOCALE)) {
      await storeService.updateStores(stores[0].id, {
        supported_locales: [
          ...locales.map((l: any) => ({ locale_code: l.locale_code })),
          { locale_code: EN_LOCALE },
        ],
      })
    }
  } catch (e) { logger.warn(`en locale: ${e}`) }

  let { data: collections } = await query.graph({
    entity: "product_collection", fields: ["id", "handle", "title"],
  })
  if (!collections.some((c: any) => c.handle === COLLECTION_HANDLE)) {
    await createCollectionsWorkflow(container).run({
      input: { collections: [{ title: COLLECTION_TITLE, handle: COLLECTION_HANDLE }] },
    })
    ;({ data: collections } = await query.graph({
      entity: "product_collection", fields: ["id", "handle", "title"],
    }))
  }
  const collectionId = collections.find((c: any) => c.handle === COLLECTION_HANDLE)!.id

  let { data: options } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.value"],
    filters: { is_exclusive: false },
  })
  if (!options.some((o: any) => o.title === SIZE_OPTION)) {
    await createProductOptionsWorkflow(container).run({
      input: {
        product_options: [
          { title: SIZE_OPTION, values: ["S", "M", "L", "XL", "2XL", "3XL", "4XL"] },
        ],
      },
    })
    ;({ data: options } = await query.graph({
      entity: "product_option",
      fields: ["id", "title", "values.value"],
      filters: { is_exclusive: false },
    }))
  }
  const sizeOptionId = options.find((o: any) => o.title === SIZE_OPTION)!.id

  const metadataFor = (p: (typeof BROXE_PRODUCTS)[number]) => ({
    supplier: "BROXE via COD Outfit",
    affiliate_platform: "COD Outfit",
    broxe_sku: p.sku,
    cost_mad: String(p.cost_mad),
    benefit_mad: String(p.benefit_mad),
    commission_mad: String(p.benefit_mad),
    delivery_included_in_price: "true",
    free_shipping: "true",
    shipping_included: "true",
    commission_note: "Delivery included in price: benefit is net of confirmation + delivery fees, shipping 0",
    ...(p.colors ? { colors: p.colors } : {}),
    source_url: "https://sell.codoutfit.ma/affiliate/broxe/offers/list",
    ...(p.drive_folder_id ? { drive_folder_id: p.drive_folder_id } : {}),
    ...(p.drive_video_id ? { drive_video_id: p.drive_video_id } : {}),
  })
  const statusFor = (p: (typeof BROXE_PRODUCTS)[number]) =>
    p.photos.length >= MIN_PHOTOS_TO_PUBLISH
      ? ProductStatus.PUBLISHED
      : ProductStatus.DRAFT
  const thumbnailFor = (p: (typeof BROXE_PRODUCTS)[number]) =>
    p.photos[0] ??
    (p.drive_video_id
      ? `https://drive.google.com/thumbnail?id=${p.drive_video_id}&sz=w800`
      : undefined)

  const { data: existing } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "thumbnail", "images.url", "metadata"],
  })
  const byHandle = new Map(existing.map((p: any) => [p.handle, p]))
  const missing = BROXE_PRODUCTS.filter((p) => !byHandle.has(p.handle))

  if (missing.length) {
    await createProductsWorkflow(container).run({
      input: {
        products: missing.map((p) => ({
          title: p.name_ar,
          handle: p.handle,
          description: p.description_ar,
          thumbnail: thumbnailFor(p),
          images: p.photos.map((url) => ({ url })),
          category_ids: [categoryId],
          collection_id: collectionId,
          weight: 500,
          status: statusFor(p),
          shipping_profile_id: shippingProfiles[0].id,
          metadata: metadataFor(p),
          options: [{ id: sizeOptionId }],
          variants: p.sizes.map((size) => ({
            title: size,
            sku: `${p.sku}-${size}`,
            options: { [SIZE_OPTION]: size },
            prices: [{ amount: p.price_mad, currency_code: "mad" }],
          })),
          sales_channels: [{ id: salesChannels[0].id }],
        })) as any,
      },
    })
    logger.info(`Created ${missing.length} BROXE men's product(s)`)
  }

  const { data: all } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "thumbnail", "images.url", "metadata", "collection_id", "categories.id"],
  })
  const toSync = BROXE_PRODUCTS.map((def) => {
    const product = all.find((p: any) => p.handle === def.handle)
    if (!product) return null
    const wanted = statusFor(def)
    const meta = metadataFor(def)
    const metaChanged = Object.entries(meta).some(
      ([k, v]) => product.metadata?.[k] !== v
    )
    if (
      product.status === wanted &&
      product.thumbnail === thumbnailFor(def) &&
      (product.images?.length ?? 0) === def.photos.length &&
      product.collection_id === collectionId &&
      !metaChanged
    ) {
      return null
    }
    return {
      id: product.id,
      title: def.name_ar,
      description: def.description_ar,
      thumbnail: thumbnailFor(def),
      images: def.photos.map((url) => ({ url })),
      status: wanted,
      collection_id: collectionId,
      // keep any extra categories already assigned
      category_ids: Array.from(new Set([categoryId, ...(product.categories ?? []).map((c: any) => c.id)])),
      metadata: { ...(product.metadata ?? {}), ...meta },
    }
  }).filter(Boolean)
  if (toSync.length) {
    await updateProductsWorkflow(container).run({
      input: { products: toSync } as any,
    })
    logger.info(`Synced ${toSync.length} BROXE men's product(s)`)
  }

  if (stockLocations[0]) {
    const { data: inventoryItems } = await query.graph({
      entity: "inventory_item",
      fields: ["id", "location_levels.location_id"],
    })
    const withoutLevel = inventoryItems.filter(
      (item: any) => !item.location_levels?.length
    )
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

  // Real FR/EN names: ar page all Arabic, fr all French, en all English.
  const upsert = async (reference: string, id: string, locale: string, translations: any) => {
    const rows = await translationService.listTranslations({
      reference, reference_id: id, locale_code: locale,
    })
    if (rows.length) await translationService.updateTranslations({ id: rows[0].id, translations })
    else await translationService.createTranslations({ reference, reference_id: id, locale_code: locale, translations })
  }
  for (const def of BROXE_PRODUCTS as any[]) {
    const product = all.find((p: any) => p.handle === def.handle)
    if (!product) continue
    await upsert("product", product.id, FR_LOCALE, { title: def.name_fr, description: def.description_fr })
    await upsert("product", product.id, EN_LOCALE, { title: def.name_en, description: def.description_en })
  }
  await upsert("product_collection", collectionId, FR_LOCALE, { title: "Mode homme" })
  await upsert("product_collection", collectionId, EN_LOCALE, { title: "Men's fashion" })
  await upsert("product_category", categoryId, FR_LOCALE, { name: "Mode homme" })
  await upsert("product_category", categoryId, EN_LOCALE, { name: "Men's clothing" })

  const published = BROXE_PRODUCTS.filter(
    (p) => statusFor(p) === ProductStatus.PUBLISHED
  ).length
  logger.info(
    `Done: ${BROXE_PRODUCTS.length} BROXE men's products (${published} published, ${
      BROXE_PRODUCTS.length - published
    } draft awaiting >=${MIN_PHOTOS_TO_PUBLISH} real photos)`
  )
}
