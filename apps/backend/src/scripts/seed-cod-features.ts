/**
 * COD features ported from cod/Bagisto — idempotent.
 *   npx medusa exec ./src/scripts/seed-cod-features.ts
 * Creates zone shipping options (Casa 20 / big cities 35 / north 40 /
 * south 45 MAD) and the automatic free-shipping promotion
 * (item subtotal > 300 MAD => shipping 0) if missing.
 */
import {
  createPromotionsWorkflow,
  createShippingOptionsWorkflow,
} from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"
import {
  BUNDLE_DISCOUNT_MAD,
  BUNDLE_PRODUCT_HANDLES,
  BUNDLE_PROMO_CODE,
  COD_ZONES,
  FREE_SHIPPING_THRESHOLD_MAD,
  STOCKDYALI_SHIPPING_OPTION,
} from "../lib/cod-config"

export default async function seedCodFeatures({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: existing } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "name", "service_zone_id", "shipping_profile_id"],
  })
  const existingNames = new Set(existing.map((o: any) => o.name))
  const template = existing[0]
  if (!template) {
    logger.warn("No shipping option found — run initial data seed first.")
    return
  }
  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "currency_code"],
  })
  const region = regions.find((r: any) => r.currency_code === "mad") || regions[0]

  const toCreate = [...COD_ZONES, STOCKDYALI_SHIPPING_OPTION].filter(
    (z) => !existingNames.has(z.name)
  ).map(
    (z) => ({
      name: z.name,
      price_type: "flat" as const,
      provider_id: "manual_manual",
      service_zone_id: template.service_zone_id,
      shipping_profile_id: template.shipping_profile_id,
      type: { label: z.code, description: "24-48h COD", code: z.code },
      prices: [
        { currency_code: "mad", amount: z.feeMad },
        ...(region ? [{ region_id: region.id, amount: z.feeMad }] : []),
      ],
      rules: [
        { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
        { attribute: "is_return", value: "false", operator: "eq" as const },
      ],
    })
  )
  if (toCreate.length) {
    await createShippingOptionsWorkflow(container).run({
      input: toCreate as any,
    })
    logger.info(`Created ${toCreate.length} COD zone shipping options.`)
  } else {
    logger.info("COD zone shipping options already exist.")
  }

  // Real free shipping: automatic promotion, 100% off shipping methods
  // when item subtotal > 300 MAD. Cart/order totals reflect 0 shipping.
  const { data: promos } = await query.graph({
    entity: "promotion",
    fields: ["id", "code"],
  })
  if (promos.some((p: any) => p.code === "FREESHIP300")) {
    logger.info("Free-shipping promotion already exists.")
  } else {
  await createPromotionsWorkflow(container).run({
    input: {
      promotionsData: [
        {
          code: "FREESHIP300",
          type: "standard",
          status: "active",
          is_automatic: true,
          application_method: {
            type: "percentage",
            target_type: "shipping_methods",
            allocation: "each",
            max_quantity: 1,
            value: 100,
            currency_code: "mad",
          },
          rules: [
            {
              attribute: "item_subtotal",
              operator: "gt",
              values: [String(FREE_SHIPPING_THRESHOLD_MAD)],
            },
          ],
        } as any,
      ],
    },
  })
  logger.info(
    `Created automatic free-shipping promotion (item_subtotal > ${FREE_SHIPPING_THRESHOLD_MAD} MAD).`
  )
  }

  // Bundle pairs: buyget promotion, BUNDLE_DISCOUNT_MAD off the second
  // bundle product when two bundle products are in the cart. Applied
  // by the storefront bundle button (code BUNDLE30); removing one
  // product drops the discount automatically.
  if (promos.some((p: any) => p.code === BUNDLE_PROMO_CODE)) {
    logger.info("Bundle promotion already exists.")
    return
  }
  const { data: bundleProducts } = await query.graph({
    entity: "product",
    fields: ["id", "handle"],
    filters: { handle: BUNDLE_PRODUCT_HANDLES },
  })
  const bundleIds = bundleProducts.map((p: any) => p.id)
  if (bundleIds.length < 2) {
    logger.warn("Bundle products not found yet — bundle promotion skipped.")
    return
  }
  const productRule = {
    attribute: "items.product.id",
    operator: "in",
    values: bundleIds,
  }
  await createPromotionsWorkflow(container).run({
    input: {
      promotionsData: [
        {
          code: BUNDLE_PROMO_CODE,
          type: "buyget",
          status: "active",
          is_automatic: false,
          application_method: {
            type: "fixed",
            target_type: "items",
            allocation: "each",
            value: BUNDLE_DISCOUNT_MAD,
            currency_code: "mad",
            max_quantity: 1,
            apply_to_quantity: 1,
            buy_rules_min_quantity: 1,
            buy_rules: [productRule],
            target_rules: [productRule],
          },
        } as any,
      ],
    },
  })
  logger.info(
    `Created bundle promotion ${BUNDLE_PROMO_CODE} (-${BUNDLE_DISCOUNT_MAD} MAD on second bundle product, ${bundleIds.length} products).`
  )
}
