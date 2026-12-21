import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ProductStatus } from "@medusajs/framework/utils"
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
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const me = await myPerms(req.scope, req)
  const b: any = req.body || {}
  const ids: string[] = [...new Set<string>((b.ids || []).map(String))].slice(0, 200)
  if (!ids.length) return res.status(400).json({ message: "no_ids" })

  if (b.action === "delete") {
    if ((me.perms.products_stock ?? 0) < 3)
      return res.status(403).json({ message: "permission denied: products_stock delete" })
    await deleteProductsWorkflow(req.scope).run({ input: { ids } })
    return res.json({ ok: true, action: "delete", count: ids.length })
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
