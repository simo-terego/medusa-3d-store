import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  deleteProductsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import { myPerms } from "../../../lib/roles"

/**
 * POST /admin/products-bulk { action: "delete"|"publish"|"draft", ids }
 * Bulk selection on the merged المنتجات page (Simo 2026-12-21).
 * Delete needs edit/delete permission (level 3), status change
 * needs write (level 2) on products_stock.
 *
 * Delete first releases inventory reservations tied to the selected
 * products only (Simo hit "Cannot remove inventory items since they
 * have reservations" deleting 45), then deletes one by one so a
 * blocked product never fails the whole batch. The response carries
 * a friendly Arabic summary — never raw English errors or IDs.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const me = await myPerms(req.scope, req)
  const b: any = req.body || {}
  const ids: string[] = [...new Set<string>((b.ids || []).map(String))].slice(0, 200)
  if (!ids.length) return res.status(400).json({ message: "no_ids" })

  if (b.action === "delete") {
    if ((me.perms.products_stock ?? 0) < 3)
      return res.status(403).json({ message: "permission denied: products_stock delete" })

    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const inventory: any = req.scope.resolve(Modules.INVENTORY)
    const logger: any = req.scope.resolve(ContainerRegistrationKeys.LOGGER)

    // Inventory items belonging to the selected products only.
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "title", "variants.inventory_items.inventory.id"],
      filters: { id: ids },
    })
    const itemIdsByProduct = new Map<string, string[]>()
    for (const p of products as any[]) {
      const items = (p.variants || []).flatMap((v: any) =>
        (v.inventory_items || []).map((ii: any) => ii.inventory?.id).filter(Boolean)
      )
      itemIdsByProduct.set(p.id, [...new Set<string>(items)])
    }

    let released = 0
    const deleted: string[] = []
    const blocked: { title: string; reason_ar: string }[] = []

    for (const id of ids) {
      const title = (products as any[]).find((p) => p.id === id)?.title || "منتج"
      try {
        const itemIds = itemIdsByProduct.get(id) || []
        if (itemIds.length) {
          const { data: reservations } = await query.graph({
            entity: "reservation_item",
            fields: ["id", "inventory_item_id", "quantity"],
            filters: { inventory_item_id: itemIds },
          })
          if (reservations.length) {
            await inventory.deleteReservationItems(
              (reservations as any[]).map((r) => r.id)
            )
            released += reservations.length
            logger.info(
              `[products-bulk] released ${reservations.length} reservation(s) for product ${id} before delete`
            )
          }
        }
        await deleteProductsWorkflow(req.scope).run({ input: { ids: [id] } })
        deleted.push(id)
      } catch (e: any) {
        const raw = String(e?.message || e)
        logger.warn(`[products-bulk] delete blocked for ${id}: ${raw}`)
        blocked.push({
          title,
          reason_ar: /reservation/i.test(raw)
            ? "عندو حجز ستوك ما قدرناش نحرروه"
            : /order/i.test(raw)
              ? "مرتبط بطلبات موجودة"
              : "ما قدرناش نحذفوه دابا، عاود المحاولة",
        })
      }
    }

    const message_ar =
      `تحذف ${deleted.length} منتج ✓` +
      (released ? ` (تحرر ${released} حجز ستوك قبل الحذف)` : "") +
      (blocked.length
        ? ` · بقى ${blocked.length} ما تحذفش: ` +
          blocked.slice(0, 5).map((x) => `${x.title} — ${x.reason_ar}`).join("، ") +
          (blocked.length > 5 ? "…" : "")
        : "")
    return res.json({
      ok: blocked.length === 0,
      action: "delete",
      count: deleted.length,
      deleted: deleted.length,
      blocked: blocked.length,
      released_reservations: released,
      message_ar,
    })
  }

  if (b.action === "publish" || b.action === "draft") {
    if ((me.perms.products_stock ?? 0) < 2)
      return res.status(403).json({ message: "permission denied: products_stock" })
    await updateProductsWorkflow(req.scope).run({
      input: {
        products: ids.map((id) => ({
          id,
          status:
            b.action === "publish" ? ProductStatus.PUBLISHED : ProductStatus.DRAFT,
        })),
      } as any,
    })
    return res.json({ ok: true, action: b.action, count: ids.length })
  }

  return res.status(400).json({ message: "unknown action" })
}
