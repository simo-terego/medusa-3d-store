import { MedusaContainer } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  ModuleRegistrationName,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStoresWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"

// Prototype seed: Morocco / MAD / COD (manual payment provider pp_system_default,
// renamed "الدفع عند الاستلام" in the storefront). Demo products only.
export default async function initial_data_seed({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillmentModuleService = container.resolve(
    ModuleRegistrationName.FULFILLMENT
  )
  const countries = ["ma"]

  const {
    result: [defaultSalesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: {
      salesChannelsData: [
        { name: "Default Sales Channel", description: "Created by Medusa" },
      ],
    },
  })

  const {
    result: [publishableApiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [
        {
          title: "Default Publishable API Key",
          type: "publishable",
          created_by: "",
        },
      ],
    },
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: publishableApiKey.id, add: [defaultSalesChannel.id] },
  })

  await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: "متجر 3D تجريبي",
          supported_currencies: [{ currency_code: "mad", is_default: true }],
          default_sales_channel_id: defaultSalesChannel.id,
        },
      ],
    },
  })

  const { result: regionResult } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "المغرب",
          currency_code: "mad",
          countries,
          payment_providers: ["pp_system_default"],
        },
      ],
    },
  })
  const region = regionResult[0]

  await createTaxRegionsWorkflow(container).run({
    input: countries.map((country_code) => ({
      country_code,
      provider_id: "tp_system",
    })),
  })

  const { result: stockLocationResult } = await createStockLocationsWorkflow(
    container
  ).run({
    input: {
      locations: [
        {
          name: "مخزن الدار البيضاء",
          address: { city: "Casablanca", country_code: "MA", address_1: "" },
        },
      ],
    },
  })
  const stockLocation = stockLocationResult[0]
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })

  const { data: shippingProfileResult } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  })
  const shippingProfile = shippingProfileResult[0]

  const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
    name: "توصيل المغرب",
    type: "shipping",
    service_zones: [
      {
        name: "المغرب",
        geo_zones: [{ country_code: "ma", type: "country" }],
      },
    ],
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })

  // Zone shipping (MAD): Casablanca 20 / big cities 35 — prototype keeps one
  // flat option; split by city in admin later.
  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "توصيل عادي — الدفع عند الاستلام",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Standard",
          description: "24-48h",
          code: "standard",
        },
        prices: [
          { currency_code: "mad", amount: 35 },
          { region_id: region.id, amount: 35 },
        ],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  })
  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: stockLocation.id, add: [defaultSalesChannel.id] },
  })

  const { result: categoryResult } = await createProductCategoriesWorkflow(
    container
  ).run({
    input: {
      product_categories: [
        { name: "أركان", is_active: true },
        { name: "صناعة تقليدية", is_active: true },
        { name: "ديكور", is_active: true },
      ],
    },
  })
  const cat = (name: string) =>
    categoryResult.find((c) => c.name === name)!.id

  const { result: opts } = await createProductOptionsWorkflow(container).run({
    input: {
      product_options: [{ title: "الحجم", values: ["صغير", "كبير"] }],
    },
  })
  const sizeOption = opts[0]

  const product = (
    title: string,
    handle: string,
    category: string,
    description: string,
    price: number,
    metadata?: Record<string, unknown>
  ) => ({
    title,
    handle,
    description,
    category_ids: [cat(category)],
    weight: 400,
    status: ProductStatus.PUBLISHED,
    shipping_profile_id: shippingProfile.id,
    metadata,
    options: [{ id: sizeOption.id }],
    variants: ["صغير", "كبير"].map((size, i) => ({
      title: size,
      sku: `${handle.toUpperCase()}-${i === 0 ? "S" : "L"}`,
      options: { الحجم: size },
      prices: [
        { amount: i === 0 ? price : Math.round(price * 1.6), currency_code: "mad" },
      ],
    })),
    sales_channels: [{ id: defaultSalesChannel.id }],
  })

  await createProductsWorkflow(container).run({
    input: {
      products: [
        product(
          "زيت أركان طبيعي",
          "argan-oil",
          "أركان",
          "زيت أركان مغربي طبيعي 100% — منتج تجريبي. الدفع عند الاستلام.",
          149
        ),
        product(
          "بابوش جلد تقليدي",
          "babouches",
          "صناعة تقليدية",
          "بابوش من الجلد الطبيعي صناعة مغربية — منتج تجريبي.",
          199
        ),
        product(
          "طاجين فخاري — شوفو بـ3D",
          "tagine-3d",
          "ديكور",
          "طاجين فخاري تقليدي. اضغط «شوف 3D» باش تدوّر المنتج وتشوفو من كل الجهات (نموذج 3D تجريبي).",
          249,
          // Sample GLB: Khronos DamagedHelmet, CC-BY-4.0 (see README-AR.md).
          // Replace with a real tagine GLB later; keep the same metadata key.
          { model_3d_url: "/models/DamagedHelmet.glb" }
        ),
        product(
          "كيسان أتاي مزخرفة",
          "tea-glasses",
          "ديكور",
          "طقم كيسان أتاي مغربية مزخرفة — منتج تجريبي.",
          129
        ),
      ],
    },
  })
  logger.info("Finished seeding Morocco demo products.")

  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id"],
  })
  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: inventoryItems.map((item) => ({
        location_id: stockLocation.id,
        stocked_quantity: 100,
        inventory_item_id: item.id,
      })),
    },
  })
  logger.info("Finished seeding inventory levels data.")
}
