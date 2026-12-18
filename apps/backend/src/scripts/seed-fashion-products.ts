/**
 * WAW Store catalogue: sneakers + streetwear, Arabic default, French optional.
 * Idempotent. Sneakers carry metadata.model_3d_url so the storefront shows
 * the 3D viewer (demo shoe GLB with midnight/beach/street colourways).
 * Old artisanat demo products are set to draft, not deleted.
 *
 *   npx medusa exec ./src/scripts/seed-fashion-products.ts
 */
import {
  createCollectionsWorkflow,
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

const AR_LOCALE = "ar-MA"
const FR_LOCALE = "fr-FR"
const COLLECTION_HANDLE = "new-drop"

const OLD_HANDLES = [
  "argan-oil", "babouches", "tagine-3d", "tea-glasses", "amlou-almond",
  "prickly-pear-oil", "saffron-taliouine", "black-soap", "ghassoul",
  "leather-bag", "berber-rug", "leather-pouf", "ceramic-plate",
  "brass-lantern", "cedar-wood-box", "moroccan-teapot",
]

const CATEGORIES: Record<string, string> = {
  "سبرديلات": "Sneakers",
  "حوايج": "Vêtements",
  "هوديز": "Hoodies",
  "جاكيطات": "Vestes",
}

type ProductDef = {
  handle: string
  category: string
  price: number
  kind: "sneaker" | "clothing"
  ar: { title: string; description: string }
  fr: { title: string; description: string }
}

const PRODUCTS: ProductDef[] = [
  { handle: "runner-x1", category: "سبرديلات", price: 449, kind: "sneaker",
    ar: { title: "سبرديلة رانر X1", description: "سبرديلة خفيفة للجري والمشي اليومي. شوفها بـ3D وبدّل اللون قبل ما تطلب. الدفع عند الاستلام." },
    fr: { title: "Sneakers Runner X1", description: "Sneakers légères pour courir et marcher au quotidien. Voyez-les en 3D et changez de couleur avant de commander. Paiement à la livraison." } },
  { handle: "air-flex", category: "سبرديلات", price: 499, kind: "sneaker",
    ar: { title: "سبرديلة إير فليكس", description: "نعل هوائي مريح طوال النهار، ستايل ستريت عصري — منتج تجريبي." },
    fr: { title: "Sneakers Air Flex", description: "Semelle à air confortable toute la journée, style street moderne — produit de démonstration." } },
  { handle: "street-low", category: "سبرديلات", price: 399, kind: "sneaker",
    ar: { title: "سبرديلة ستريت لو", description: "سبرديلة قصيرة للستايل اليومي، كتمشي مع كلشي — منتج تجريبي." },
    fr: { title: "Sneakers Street Low", description: "Sneakers basses pour le style quotidien, vont avec tout — produit de démonstration." } },
  { handle: "retro-high", category: "سبرديلات", price: 529, kind: "sneaker",
    ar: { title: "سبرديلة ريترو هاي", description: "سبرديلة عالية بروح ريترو، حضور قوي في الشارع — منتج تجريبي." },
    fr: { title: "Sneakers Retro High", description: "Sneakers montantes esprit rétro, forte présence dans la rue — produit de démonstration." } },
  { handle: "trail-grip", category: "سبرديلات", price: 479, kind: "sneaker",
    ar: { title: "سبرديلة تريل غريب", description: "نعل قوي للطرق الوعرة والمغامرات — منتج تجريبي." },
    fr: { title: "Sneakers Trail Grip", description: "Semelle robuste pour les chemins difficiles et l'aventure — produit de démonstration." } },
  { handle: "court-white", category: "سبرديلات", price: 429, kind: "sneaker",
    ar: { title: "سبرديلة كورت بيضاء", description: "بيضاء نقية، كلاسيك ما كيموتش — منتج تجريبي." },
    fr: { title: "Sneakers Court Blanches", description: "Blanches et épurées, un classique intemporel — produit de démonstration." } },
  { handle: "neon-pulse", category: "سبرديلات", price: 459, kind: "sneaker",
    ar: { title: "سبرديلة نيون بولس", description: "ألوان نيون كتخطف العين، للي كيبغي يبان — منتج تجريبي." },
    fr: { title: "Sneakers Neon Pulse", description: "Couleurs néon qui attirent l'œil, pour ceux qui veulent se démarquer — produit de démonstration." } },
  { handle: "urban-knit", category: "سبرديلات", price: 419, kind: "sneaker",
    ar: { title: "سبرديلة أوربان نيت", description: "قماش محبوك كيتنفس، راحة بحال التقاشر — منتج تجريبي." },
    fr: { title: "Sneakers Urban Knit", description: "Maille respirante, confort comme une chaussette — produit de démonstration." } },
  { handle: "oversize-hoodie", category: "هوديز", price: 299, kind: "clothing",
    ar: { title: "هودي أوفرسايز", description: "هودي واسع بقماش ثقيل ودافئ، ستايل ستريت — منتج تجريبي." },
    fr: { title: "Hoodie Oversize", description: "Hoodie ample en tissu épais et chaud, style street — produit de démonstration." } },
  { handle: "graphic-tee", category: "حوايج", price: 149, kind: "clothing",
    ar: { title: "تيشيرت غرافيك", description: "تيشيرت قطني بطبعة عصرية — منتج تجريبي." },
    fr: { title: "T-shirt Graphique", description: "T-shirt en coton avec imprimé moderne — produit de démonstration." } },
  { handle: "cargo-pants", category: "حوايج", price: 279, kind: "clothing",
    ar: { title: "سروال كارغو", description: "كارغو بجيوب عملية وقصّة عصرية — منتج تجريبي." },
    fr: { title: "Pantalon Cargo", description: "Cargo avec poches pratiques et coupe moderne — produit de démonstration." } },
  { handle: "denim-jacket", category: "جاكيطات", price: 399, kind: "clothing",
    ar: { title: "جاكيطة جينز", description: "جاكيطة جينز كلاسيك كتمشي مع كل ستايل — منتج تجريبي." },
    fr: { title: "Veste en Jean", description: "Veste en jean classique qui va avec tous les styles — produit de démonstration." } },
  { handle: "bomber-jacket", category: "جاكيطات", price: 449, kind: "clothing",
    ar: { title: "جاكيطة بومبر", description: "بومبر خفيفة ودافئة بروح الشارع — منتج تجريبي." },
    fr: { title: "Veste Bomber", description: "Bomber léger et chaud, esprit street — produit de démonstration." } },
  { handle: "sweatshirt", category: "هوديز", price: 229, kind: "clothing",
    ar: { title: "سويت شيرت", description: "سويت مريح للبرد الخفيف — منتج تجريبي." },
    fr: { title: "Sweatshirt", description: "Sweat confortable pour les journées fraîches — produit de démonstration." } },
  { handle: "jogger", category: "حوايج", price: 199, kind: "clothing",
    ar: { title: "سروال جوغر", description: "جوغر رياضي مريح للنهار كامل — منتج تجريبي." },
    fr: { title: "Jogging", description: "Jogging sport confortable toute la journée — produit de démonstration." } },
  { handle: "street-cap", category: "حوايج", price: 99, kind: "clothing",
    ar: { title: "كاسكيطة ستريت", description: "كاسكيطة عصرية كتكمل اللوك — منتج تجريبي." },
    fr: { title: "Casquette Street", description: "Casquette moderne qui complète le look — produit de démonstration." } },
]

const SNEAKER_SIZES = ["40", "41", "42", "43", "44", "45"]
const CLOTHING_SIZES = ["S", "M", "L", "XL"]
const COLORS = ["أسود", "أبيض", "أحمر"]
const CLOTHING_COLORS = ["أسود", "بيج", "أزرق"]

export default async function seedFashionProducts({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const translationService: any = container.resolve(Modules.TRANSLATION)
  const storeService: any = container.resolve(Modules.STORE)

  const existingLocales = await translationService.listLocales({
    code: [AR_LOCALE, FR_LOCALE],
  })
  if (!existingLocales.some((l: any) => l.code === AR_LOCALE)) {
    await translationService.createLocales({ code: AR_LOCALE, name: "Arabic (Morocco)" })
  }
  const { data: stores } = await query.graph({ entity: "store", fields: ["id"] })
  if (!stores[0]) throw new MedusaError(MedusaError.Types.NOT_FOUND, "No store found.")
  await storeService.updateStores(stores[0].id, {
    name: "WAW Store — واو",
    supported_locales: [{ locale_code: AR_LOCALE }, { locale_code: FR_LOCALE }],
  })

  const { data: salesChannels } = await query.graph({ entity: "sales_channel", fields: ["id"] })
  const { data: shippingProfiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  const { data: stockLocations } = await query.graph({ entity: "stock_location", fields: ["id"] })
  if (!salesChannels[0] || !shippingProfiles[0]) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Run the initial seed first.")
  }

  // Categories
  let { data: categories } = await query.graph({
    entity: "product_category", fields: ["id", "name"],
  })
  const missingCats = Object.keys(CATEGORIES).filter(
    (name) => !categories.some((c: any) => c.name === name)
  )
  if (missingCats.length) {
    await createProductCategoriesWorkflow(container).run({
      input: { product_categories: missingCats.map((name) => ({ name, is_active: true })) },
    })
    ;({ data: categories } = await query.graph({
      entity: "product_category", fields: ["id", "name"],
    }))
    logger.info(`Created categories: ${missingCats.join(", ")}`)
  }
  const categoryId = (name: string) =>
    categories.find((c: any) => c.name === name)!.id

  // Options: المقاس + اللون
  let { data: options } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.value"],
    filters: { is_exclusive: false },
  })
  const wantedOptions = [
    { title: "المقاس", values: [...SNEAKER_SIZES, ...CLOTHING_SIZES] },
    { title: "اللون", values: [...new Set([...COLORS, ...CLOTHING_COLORS])] },
  ]
  const missingOptions = wantedOptions.filter(
    (o) => !options.some((existing: any) => existing.title === o.title)
  )
  if (missingOptions.length) {
    await createProductOptionsWorkflow(container).run({
      input: { product_options: missingOptions },
    })
    ;({ data: options } = await query.graph({
      entity: "product_option",
      fields: ["id", "title", "values.value"],
      filters: { is_exclusive: false },
    }))
  }
  const sizeOption = options.find((o: any) => o.title === "المقاس")
  const colorOption = options.find((o: any) => o.title === "اللون")

  // Collection
  const { data: existingCollections } = await query.graph({
    entity: "product_collection", fields: ["id", "title", "handle"],
  })
  let collection: any = existingCollections.find(
    (c: any) => c.handle === COLLECTION_HANDLE
  )
  if (!collection) {
    const { result } = await createCollectionsWorkflow(container).run({
      input: { collections: [{ title: "جديد — New Drop", handle: COLLECTION_HANDLE }] },
    })
    collection = result[0]
  }

  // Hide old artisanat demo products (draft, not deleted)
  const { data: existingProducts } = await query.graph({
    entity: "product", fields: ["id", "handle", "status", "collection_id", "thumbnail"],
  })
  const oldPublished = existingProducts.filter(
    (p: any) => OLD_HANDLES.includes(p.handle) && p.status === "published"
  )
  if (oldPublished.length) {
    await updateProductsWorkflow(container).run({
      input: {
        products: oldPublished.map((p: any) => ({
          id: p.id, status: ProductStatus.DRAFT,
        })),
      } as any,
    })
    logger.info(`Set ${oldPublished.length} old demo product(s) to draft`)
  }

  const existingByHandle = new Map(existingProducts.map((p: any) => [p.handle, p]))
  const missing = PRODUCTS.filter((p) => !existingByHandle.has(p.handle))

  if (missing.length) {
    await createProductsWorkflow(container).run({
      input: {
        products: missing.map((p) => {
          const sizes = p.kind === "sneaker" ? SNEAKER_SIZES : CLOTHING_SIZES
          const colors = p.kind === "sneaker" ? COLORS : CLOTHING_COLORS
          return {
            title: p.ar.title,
            handle: p.handle,
            description: p.ar.description,
            thumbnail: `/products/${p.handle}.svg`,
            images: [{ url: `/products/${p.handle}.svg` }],
            category_ids: [categoryId(p.category)],
            collection_id: collection.id,
            weight: p.kind === "sneaker" ? 800 : 500,
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfiles[0].id,
            metadata:
              p.kind === "sneaker"
                ? { model_3d_url: "/models/sneaker.glb", drop: "new" }
                : { drop: "new" },
            options: [{ id: sizeOption!.id }, { id: colorOption!.id }],
            variants: colors.flatMap((color) =>
              sizes.map((size) => ({
                title: `${color} / ${size}`,
                sku: `${p.handle.toUpperCase()}-${color}-${size}`,
                options: { "المقاس": size, "اللون": color },
                prices: [{ amount: p.price, currency_code: "mad" }],
              }))
            ),
            sales_channels: [{ id: salesChannels[0].id }],
          }
        }) as any,
      },
    })
    logger.info(`Created ${missing.length} fashion product(s)`)
  }

  const { data: allProducts } = await query.graph({
    entity: "product", fields: ["id", "handle", "collection_id", "thumbnail"],
  })
  const catalogue = allProducts.filter((p: any) =>
    PRODUCTS.some((def) => def.handle === p.handle)
  )
  const needsUpdate = catalogue.filter(
    (p: any) =>
      p.collection_id !== collection.id ||
      p.thumbnail !== `/products/${p.handle}.svg`
  )
  if (needsUpdate.length) {
    await updateProductsWorkflow(container).run({
      input: {
        products: needsUpdate.map((p: any) => ({
          id: p.id,
          collection_id: collection.id,
          thumbnail: `/products/${p.handle}.svg`,
          images: [{ url: `/products/${p.handle}.svg` }],
        })),
      } as any,
    })
  }

  if (stockLocations[0]) {
    const { data: inventoryItems } = await query.graph({
      entity: "inventory_item", fields: ["id", "location_levels.location_id"],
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

  const upsertTranslation = async (
    reference: string, referenceId: string, translations: Record<string, string>
  ) => {
    const existing = await translationService.listTranslations({
      reference, reference_id: referenceId, locale_code: FR_LOCALE,
    })
    if (existing.length) {
      await translationService.updateTranslations({ id: existing[0].id, translations })
    } else {
      await translationService.createTranslations({
        reference, reference_id: referenceId, locale_code: FR_LOCALE, translations,
      })
    }
  }
  for (const def of PRODUCTS) {
    const product = catalogue.find((p: any) => p.handle === def.handle)
    if (product) {
      await upsertTranslation("product", product.id, {
        title: def.fr.title, description: def.fr.description,
      })
    }
  }
  for (const [arName, frName] of Object.entries(CATEGORIES)) {
    const category = categories.find((c: any) => c.name === arName)
    if (category) await upsertTranslation("product_category", category.id, { name: frName })
  }
  await upsertTranslation("product_collection", collection.id, { title: "Nouveautés — New Drop" })

  logger.info(`Done: ${catalogue.length} fashion products, Arabic default, French optional`)
}
