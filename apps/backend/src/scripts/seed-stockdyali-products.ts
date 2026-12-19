/**
 * Stock Dyali (belara shop) women's clothing — 31 affiliate COD products.
 * Data: ./stockdyali-data.ts (mirror: /stockdyali-products.json).
 * Simo rule: publish only products with many real photos (>=3); the rest are
 * created as drafts until the signed-in browser collection fills photos +
 * Drive folder/video ids. Video is never hosted: metadata.drive_video_id is
 * streamed by the storefront Drive facade (/preview embed, click-to-load).
 * Idempotent: re-running syncs price/photos/metadata/status/translations.
 *
 *   npx medusa exec ./src/scripts/seed-stockdyali-products.ts
 */
import {
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"

import { STOCKDYALI_PRODUCTS } from "./stockdyali-data"

const FR_LOCALE = "fr-FR"
const CATEGORY = "ملابس نسائية"
const SIZE_OPTION = "مقاس نسائي ملابس"
const MIN_PHOTOS_TO_PUBLISH = 3

export default async function seedStockDyaliProducts({ container }: ExecArgs) {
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
    fields: ["id", "name"],
  })
  if (!categories.some((c: any) => c.name === CATEGORY)) {
    await createProductCategoriesWorkflow(container).run({
      input: { product_categories: [{ name: CATEGORY, is_active: true }] },
    })
    ;({ data: categories } = await query.graph({
      entity: "product_category",
      fields: ["id", "name"],
    }))
  }
  const categoryId = categories.find((c: any) => c.name === CATEGORY)!.id

  let { data: options } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.value"],
    filters: { is_exclusive: false },
  })
  if (!options.some((o: any) => o.title === SIZE_OPTION)) {
    await createProductOptionsWorkflow(container).run({
      input: {
        product_options: [
          { title: SIZE_OPTION, values: ["S", "M", "L", "XL", "2XL", "3XL"] },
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

  const metadataFor = (p: (typeof STOCKDYALI_PRODUCTS)[number]) => ({
    supplier: "Stock Dyali (belara shop)",
    affiliate_platform: "Stock Dyali",
    stockdyali_sku: p.sku,
    commission_mad: String(p.commission_mad),
    delivery_included_in_price: "true",
    free_shipping: "true",
    shipping_included: "true",
    commission_note: "Delivery included in Stock Dyali price; commission is pure profit",
    ...(p.colors?.length ? { colors: p.colors.join(", ") } : {}),
    source_url: "https://app.stockdyali.ma/ar/app/partner/all-products",
    ...(p.drive_folder_id ? { drive_folder_id: p.drive_folder_id } : {}),
    ...(p.drive_video_id ? { drive_video_id: p.drive_video_id } : {}),
  })
  const statusFor = (p: (typeof STOCKDYALI_PRODUCTS)[number]) =>
    p.photos.length >= MIN_PHOTOS_TO_PUBLISH
      ? ProductStatus.PUBLISHED
      : ProductStatus.DRAFT
  const thumbnailFor = (p: (typeof STOCKDYALI_PRODUCTS)[number]) =>
    p.photos[0] ??
    (p.drive_video_id
      ? `https://drive.google.com/thumbnail?id=${p.drive_video_id}&sz=w800`
      : undefined)

  const { data: existing } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "thumbnail", "images.url", "metadata"],
  })
  const byHandle = new Map(existing.map((p: any) => [p.handle, p]))
  const missing = STOCKDYALI_PRODUCTS.filter((p) => !byHandle.has(p.handle))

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
          weight: 500,
          status: statusFor(p),
          shipping_profile_id: shippingProfiles[0].id,
          metadata: metadataFor(p),
          options: [{ id: sizeOptionId }],
          variants: p.sizes.map((size) => ({
            title: size,
            sku: `SD-${p.sku}-${size}`,
            options: { [SIZE_OPTION]: size },
            prices: [{ amount: p.price_mad, currency_code: "mad" }],
          })),
          sales_channels: [{ id: salesChannels[0].id }],
        })) as any,
      },
    })
    logger.info(`Created ${missing.length} Stock Dyali product(s)`)
  }

  const { data: all } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "thumbnail", "images.url", "metadata"],
  })
  const toSync = STOCKDYALI_PRODUCTS.map((def) => {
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
      metadata: { ...(product.metadata ?? {}), ...meta },
    }
  }).filter(Boolean)
  if (toSync.length) {
    await updateProductsWorkflow(container).run({
      input: { products: toSync } as any,
    })
    logger.info(`Synced ${toSync.length} Stock Dyali product(s)`)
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

  // French fallback titles until real FR names are collected.
  for (const def of STOCKDYALI_PRODUCTS) {
    const product = all.find((p: any) => p.handle === def.handle)
    if (!product) continue
    const translations = {
      title: `${def.name_ar} — mode femme`,
      description:
        "Mode femme, paiement à la livraison partout au Maroc.",
    }
    const rows = await translationService.listTranslations({
      reference: "product",
      reference_id: product.id,
      locale_code: FR_LOCALE,
    })
    if (rows.length) {
      await translationService.updateTranslations({
        id: rows[0].id,
        translations,
      })
    } else {
      await translationService.createTranslations({
        reference: "product",
        reference_id: product.id,
        locale_code: FR_LOCALE,
        translations,
      })
    }
  }

  const published = STOCKDYALI_PRODUCTS.filter(
    (p) => statusFor(p) === ProductStatus.PUBLISHED
  ).length
  logger.info(
    `Done: ${STOCKDYALI_PRODUCTS.length} Stock Dyali products (${published} published, ${
      STOCKDYALI_PRODUCTS.length - published
    } draft awaiting >=${MIN_PHOTOS_TO_PUBLISH} real photos)`
  )
}
