/**
 * COD features ported from cod/Bagisto — idempotent.
 *   npx medusa exec ./src/scripts/seed-cod-features.ts
 * Creates zone shipping options (Casa 20 / big cities 35 / north 40 /
 * south 45 MAD) if missing. Existing options/products untouched.
 */
import { createShippingOptionsWorkflow } from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"
import { COD_ZONES } from "../lib/cod-config"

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

  const toCreate = COD_ZONES.filter((z) => !existingNames.has(z.name)).map(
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
  if (!toCreate.length) {
    logger.info("COD zone shipping options already exist — nothing to do.")
    return
  }
  await createShippingOptionsWorkflow(container).run({ input: toCreate as any })
  logger.info(`Created ${toCreate.length} COD zone shipping options.`)
}
