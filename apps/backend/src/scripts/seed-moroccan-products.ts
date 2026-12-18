/**
 * Moroccan catalogue + Arabic/French locales (idempotent).
 *
 * Arabic is the store default: product/category/collection base fields are
 * Arabic, French is stored as Medusa translations (fr-FR). The storefront
 * defaults to ar-MA and lets the customer switch to French.
 *
 *   npx medusa exec ./src/scripts/seed-moroccan-products.ts
 *
 * Re-running is safe: existing handles are kept, translations are updated,
 * and only missing products are created. Prices are demo MAD prices.
 */
import {
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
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
const COLLECTION_HANDLE = "moroccan-products"

type ProductDef = {
  handle: string
  category: string
  price: number
  ar: { title: string; description: string }
  fr: { title: string; description: string }
}

const CATEGORIES: Record<string, string> = {
  "أركان": "Argan & naturel",
  "صناعة تقليدية": "Artisanat",
  "ديكور": "Décoration",
}

const PRODUCTS: ProductDef[] = [
  { handle: "argan-oil", category: "أركان", price: 149,
    ar: { title: "زيت أركان طبيعي", description: "زيت أركان مغربي طبيعي 100% — منتج تجريبي. الدفع عند الاستلام." },
    fr: { title: "Huile d'argan naturelle", description: "Huile d'argan marocaine 100% naturelle — produit de démonstration. Paiement à la livraison." } },
  { handle: "babouches", category: "صناعة تقليدية", price: 199,
    ar: { title: "بابوش جلد تقليدي", description: "بابوش من الجلد الطبيعي صناعة مغربية — منتج تجريبي." },
    fr: { title: "Babouches en cuir traditionnelles", description: "Babouches en cuir naturel, fabrication marocaine — produit de démonstration." } },
  { handle: "tagine-3d", category: "ديكور", price: 249,
    ar: { title: "طاجين فخاري — شوفو بـ3D", description: "طاجين فخاري تقليدي. اضغط «شوف 3D» باش تدوّر المنتج وتشوفو من كل الجهات (نموذج 3D تجريبي)." },
    fr: { title: "Tajine en terre cuite — voir en 3D", description: "Tajine traditionnel en terre cuite. Cliquez sur « Voir en 3D » pour le faire pivoter (modèle 3D de démonstration)." } },
  { handle: "tea-glasses", category: "ديكور", price: 129,
    ar: { title: "كيسان أتاي مزخرفة", description: "طقم كيسان أتاي مغربية مزخرفة — منتج تجريبي." },
    fr: { title: "Verres à thé décorés", description: "Set de verres à thé marocains décorés — produit de démonstration." } },
  { handle: "amlou-almond", category: "أركان", price: 179,
    ar: { title: "أملو باللوز والعسل", description: "أملو مغربي باللوز وزيت أركان والعسل الحر — منتج تجريبي." },
    fr: { title: "Amlou aux amandes et miel", description: "Amlou marocain aux amandes, huile d'argan et miel pur — produit de démonstration." } },
  { handle: "prickly-pear-oil", category: "أركان", price: 299,
    ar: { title: "زيت بذور التين الشوكي", description: "زيت بذور الهندية للعناية بالبشرة — منتج تجريبي." },
    fr: { title: "Huile de pépins de figue de barbarie", description: "Huile de pépins de figue de barbarie pour le soin de la peau — produit de démonstration." } },
  { handle: "saffron-taliouine", category: "أركان", price: 249,
    ar: { title: "زعفران حر تاليوين", description: "زعفران مغربي حر من تاليوين — منتج تجريبي." },
    fr: { title: "Safran pur de Taliouine", description: "Safran marocain pur de Taliouine — produit de démonstration." } },
  { handle: "black-soap", category: "أركان", price: 59,
    ar: { title: "صابون بلدي أسود", description: "صابون بلدي تقليدي للحمام المغربي — منتج تجريبي." },
    fr: { title: "Savon noir traditionnel", description: "Savon noir traditionnel pour le hammam marocain — produit de démonstration." } },
  { handle: "ghassoul", category: "أركان", price: 69,
    ar: { title: "غاسول مغربي طبيعي", description: "غاسول طبيعي للشعر والبشرة — منتج تجريبي." },
    fr: { title: "Ghassoul marocain naturel", description: "Ghassoul naturel pour les cheveux et la peau — produit de démonstration." } },
  { handle: "leather-bag", category: "صناعة تقليدية", price: 349,
    ar: { title: "حقيبة جلد مغربية", description: "حقيبة من الجلد الطبيعي صناعة يدوية — منتج تجريبي." },
    fr: { title: "Sac en cuir marocain", description: "Sac en cuir naturel fait main — produit de démonstration." } },
  { handle: "berber-rug", category: "ديكور", price: 599,
    ar: { title: "زربية أمازيغية صغيرة", description: "زربية أمازيغية منسوجة يدوياً — منتج تجريبي." },
    fr: { title: "Petit tapis berbère", description: "Tapis berbère tissé à la main — produit de démonstration." } },
  { handle: "leather-pouf", category: "ديكور", price: 299,
    ar: { title: "بوف جلد تقليدي", description: "بوف مغربي من الجلد الطبيعي — منتج تجريبي." },
    fr: { title: "Pouf en cuir traditionnel", description: "Pouf marocain en cuir naturel — produit de démonstration." } },
  { handle: "ceramic-plate", category: "ديكور", price: 119,
    ar: { title: "صحن خزفي مزخرف", description: "صحن خزفي مغربي مزخرف يدوياً — منتج تجريبي." },
    fr: { title: "Assiette en céramique décorée", description: "Assiette marocaine en céramique décorée à la main — produit de démonstration." } },
  { handle: "brass-lantern", category: "ديكور", price: 229,
    ar: { title: "فانوس نحاسي مغربي", description: "فانوس تقليدي من النحاس للديكور — منتج تجريبي." },
    fr: { title: "Lanterne marocaine en laiton", description: "Lanterne traditionnelle en laiton pour la décoration — produit de démonstration." } },
  { handle: "cedar-wood-box", category: "صناعة تقليدية", price: 159,
    ar: { title: "صندوق خشب الأرز", description: "صندوق منحوت من خشب الأرز المغربي — منتج تجريبي." },
    fr: { title: "Coffret en bois de cèdre", description: "Coffret sculpté en bois de cèdre marocain — produit de démonstration." } },
  { handle: "moroccan-teapot", category: "صناعة تقليدية", price: 189,
    ar: { title: "براد أتاي مغربي", description: "براد تقليدي لتحضير أتاي المغربي — منتج تجريبي." },
    fr: { title: "Théière marocaine", description: "Théière traditionnelle pour le thé marocain — produit de démonstration." } },
]

export default async function seedMoroccanProducts({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const translationService: any = container.resolve(Modules.TRANSLATION)
  const storeService: any = container.resolve(Modules.STORE)

  // ---- Locales: Arabic default, French optional ---------------------------
  const existingLocales = await translationService.listLocales({
    code: [AR_LOCALE, FR_LOCALE],
  })
  if (!existingLocales.some((l: any) => l.code === AR_LOCALE)) {
    await translationService.createLocales({
      code: AR_LOCALE,
      name: "Arabic (Morocco)",
    })
    logger.info(`Created locale ${AR_LOCALE}`)
  }

  const { data: stores } = await query.graph({
    entity: "store",
    fields: ["id"],
  })
  if (!stores[0]) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "No store found.")
  }
  await storeService.updateStores(stores[0].id, {
    supported_locales: [
      { locale_code: AR_LOCALE },
      { locale_code: FR_LOCALE },
    ],
  })
  logger.info(`Store locales set: ${AR_LOCALE} (default), ${FR_LOCALE}`)

  // ---- Prerequisites -------------------------------------------------------
  const { data: salesChannels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
  })
  const { data: shippingProfiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  })
  const { data: stockLocations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
  })
  const { data: categories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name"],
  })
  const { data: options } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.value"],
    filters: { is_exclusive: false },
  })
  const sizeOption = options.find((o: any) => o.title === "الحجم")
  if (!salesChannels[0] || !shippingProfiles[0] || !sizeOption) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Missing sales channel, shipping profile or الحجم option. Run the initial seed first."
    )
  }
  const categoryId = (name: string) => {
    const category = categories.find((c: any) => c.name === name)
    if (!category) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Category "${name}" not found.`
      )
    }
    return category.id
  }

  // ---- Collection ----------------------------------------------------------
  const { data: existingCollections } = await query.graph({
    entity: "product_collection",
    fields: ["id", "title", "handle"],
  })
  let collection: any = existingCollections.find(
    (c: any) => c.handle === COLLECTION_HANDLE
  )
  if (!collection) {
    const { result } = await createCollectionsWorkflow(container).run({
      input: {
        collections: [{ title: "منتجات مغربية", handle: COLLECTION_HANDLE }],
      },
    })
    collection = result[0]
    logger.info("Created collection منتجات مغربية")
  }

  // ---- Products ------------------------------------------------------------
  const { data: existingProducts } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "collection_id"],
  })
  const existingByHandle = new Map(
    existingProducts.map((p: any) => [p.handle, p])
  )
  const missing = PRODUCTS.filter((p) => !existingByHandle.has(p.handle))

  if (missing.length) {
    await createProductsWorkflow(container).run({
      input: {
        products: missing.map((p) => ({
          title: p.ar.title,
          handle: p.handle,
          description: p.ar.description,
          thumbnail: `/products/${p.handle}.svg`,
          images: [{ url: `/products/${p.handle}.svg` }],
          category_ids: [categoryId(p.category)],
          collection_id: collection.id,
          weight: 400,
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfiles[0].id,
          options: [{ id: sizeOption.id }],
          variants: ["صغير", "كبير"].map((size, i) => ({
            title: size,
            sku: `${p.handle.toUpperCase()}-${i === 0 ? "S" : "L"}`,
            options: { "الحجم": size },
            prices: [
              {
                amount: i === 0 ? p.price : Math.round(p.price * 1.6),
                currency_code: "mad",
              },
            ],
          })),
          sales_channels: [{ id: salesChannels[0].id }],
        })) as any,
      },
    })
    logger.info(`Created ${missing.length} Moroccan product(s)`)
  } else {
    logger.info("All Moroccan products already exist")
  }

  // Assign every catalogue product to the collection (homepage rail).
  const { data: allProducts } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "collection_id", "thumbnail"],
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
    logger.info(
      `Updated ${needsUpdate.length} product(s): collection + thumbnail`
    )
  }

  // Inventory for variants that have none yet.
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
            stocked_quantity: 100,
          })),
        },
      })
      logger.info(`Stocked ${withoutLevel.length} inventory item(s) x100`)
    }
  }

  // ---- French translations --------------------------------------------------
  const upsertTranslation = async (
    reference: string,
    referenceId: string,
    translations: Record<string, string>
  ) => {
    const existing = await translationService.listTranslations({
      reference,
      reference_id: referenceId,
      locale_code: FR_LOCALE,
    })
    if (existing.length) {
      await translationService.updateTranslations({
        id: existing[0].id,
        translations,
      })
    } else {
      await translationService.createTranslations({
        reference,
        reference_id: referenceId,
        locale_code: FR_LOCALE,
        translations,
      })
    }
  }

  for (const def of PRODUCTS) {
    const product = catalogue.find((p: any) => p.handle === def.handle)
    if (product) {
      await upsertTranslation("product", product.id, {
        title: def.fr.title,
        description: def.fr.description,
      })
    }
  }
  for (const [arName, frName] of Object.entries(CATEGORIES)) {
    const category = categories.find((c: any) => c.name === arName)
    if (category) {
      await upsertTranslation("product_category", category.id, {
        name: frName,
      })
    }
  }
  await upsertTranslation("product_collection", collection.id, {
    title: "Produits marocains",
  })

  logger.info(
    `Done: ${catalogue.length} products, Arabic default (${AR_LOCALE}), French optional (${FR_LOCALE})`
  )
}
