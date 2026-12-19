/**
 * Affiliate free shipping (Simo, 2026-12-19): COD Outfit / BROXE /
 * AZClassic / Samara benefit is net of confirmation + delivery fees
 * (price - cost - benefit = 50 MAD on every product), so delivery is
 * included in the customer price like Stock Dyali: shipping 0 always
 * + "free shipping — included in the price" badge. Marks every
 * existing affiliate product in the DB. Idempotent.
 *
 *   npx medusa exec ./src/scripts/seed-affiliate-free-shipping.ts
 */
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"

const AFFILIATE_MARKERS = [
  "cod outfit",
  "broxe",
  "azclassic",
  "samara",
  "affipartner",
]

export default async function seedAffiliateFreeShipping({
  container,
}: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "metadata"],
  })

  const isAffiliate = (p: any) => {
    const meta = p.metadata ?? {}
    const haystack = [
      meta.affiliate_platform,
      meta.supplier,
      meta.source_url,
      p.handle,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
    return (
      Boolean(meta.affiliate_sku || meta.broxe_sku) ||
      AFFILIATE_MARKERS.some((marker) => haystack.includes(marker))
    )
  }

  const toUpdate = products
    .filter(isAffiliate)
    .filter(
      (p: any) =>
        p.metadata?.free_shipping !== "true" ||
        p.metadata?.shipping_included !== "true"
    )
    .map((p: any) => ({
      id: p.id,
      metadata: {
        ...(p.metadata ?? {}),
        delivery_included_in_price: "true",
        free_shipping: "true",
        shipping_included: "true",
        commission_note:
          "Delivery included in price: benefit is net of confirmation + delivery fees, shipping 0",
      },
    }))

  if (toUpdate.length) {
    await updateProductsWorkflow(container).run({
      input: { products: toUpdate } as any,
    })
  }
  const affiliate = products.filter(isAffiliate)
  logger.info(
    `Affiliate free shipping: ${affiliate.length} affiliate product(s), ` +
      `${toUpdate.length} updated, ` +
      `${affiliate.filter((p: any) => p.status === "published").length} published`
  )
}
