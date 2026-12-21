import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, ProductStatus } from "@medusajs/framework/utils"
import { createProductsWorkflow } from "@medusajs/medusa/core-flows"
import { myPerms } from "../../../lib/roles"
import {
  fetchStoreProducts,
  importHandle,
  spyStats,
} from "../../../lib/store-import"

/**
 * POST /admin/store-import
 *  { action: "preview", url }            -> platform + spy + products
 *  { action: "import", url, external_ids } -> create selected as DRAFT
 * Public Shopify/WooCommerce product APIs only (see lib/store-import).
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const me = await myPerms(req.scope, req)
  if ((me.perms.products_stock ?? 0) < 2)
    return res.status(403).json({ message: "permission denied: products_stock" })
  const b: any = req.body || {}

  let fetched
  try {
    fetched = await fetchStoreProducts(String(b.url || ""))
  } catch (e: any) {
    const code = e?.message || "fetch_failed"
    return res.status(code === "rate_limited" ? 429 : 400).json({ message: code })
  }
  const { origin, platform, products } = fetched

  const query: any = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: existing } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "metadata"],
  })
  const existingHandles = new Set(existing.map((p: any) => p.handle))
  const existingSources = new Set(
    existing.map((p: any) => p.metadata?.source_url).filter(Boolean)
  )
  const withDup = products.map((p) => ({
    ...p,
    import_handle: importHandle(origin, p.handle),
    duplicate:
      existingHandles.has(importHandle(origin, p.handle)) ||
      existingSources.has(p.url),
  }))

  if (b.action === "preview") {
    return res.json({
      origin,
      platform,
      spy: spyStats(products),
      products: withDup.slice(0, 300),
    })
  }

  if (b.action === "import") {
    const ids = new Set((b.external_ids || []).map(String))
    const selected = withDup.filter((p) => ids.has(p.external_id) && !p.duplicate)
    if (!selected.length)
      return res.status(400).json({ message: "nothing_to_import" })

    const { data: shippingProfiles } = await query.graph({
      entity: "shipping_profile",
      fields: ["id"],
    })
    const { data: salesChannels } = await query.graph({
      entity: "sales_channel",
      fields: ["id"],
    })

    const created: string[] = []
    const failed: { title: string; error: string }[] = []
    for (const p of selected.slice(0, 50)) {
      try {
        const variantTitles = [
          ...new Set(p.variants.map((v) => v.title || "Default")),
        ].slice(0, 20)
        await createProductsWorkflow(req.scope).run({
          input: {
            products: [
              {
                title: p.title,
                handle: p.import_handle,
                description: p.description || undefined,
                thumbnail: p.images[0],
                images: p.images.map((url) => ({ url })),
                weight: 500,
                status: ProductStatus.DRAFT,
                shipping_profile_id: shippingProfiles[0]?.id,
                metadata: {
                  source_url: p.url,
                  source_platform: platform,
                  source_store: origin,
                  source_external_id: p.external_id,
                  source_currency: p.currency || "",
                  imported_at: new Date().toISOString(),
                },
                options: [{ title: "المقاس", values: variantTitles }],
                variants: variantTitles.map((title) => {
                  const v = p.variants.find((x) => (x.title || "Default") === title)
                  return {
                    title,
                    sku: v?.sku
                      ? `${p.import_handle}-${v.sku}`.slice(0, 60)
                      : undefined,
                    options: { "المقاس": title },
                    prices: [
                      {
                        amount: Math.max(1, Math.round(v?.price || p.price || 1)),
                        currency_code: "mad",
                      },
                    ],
                  }
                }),
                sales_channels: salesChannels[0]
                  ? [{ id: salesChannels[0].id }]
                  : undefined,
              } as any,
            ],
          },
        })
        created.push(p.import_handle)
      } catch (e: any) {
        failed.push({ title: p.title, error: String(e?.message || e).slice(0, 200) })
      }
    }
    return res.json({ ok: true, created, failed })
  }

  return res.status(400).json({ message: "unknown action" })
}
