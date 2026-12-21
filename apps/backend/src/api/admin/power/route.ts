import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { liveStats, powerStats } from "../../../lib/node-power"
import { requirePerm } from "../../../lib/roles"

/** قوة Medusa: live measured metrics — events, workflows, jobs, cache, API timings, DB counts. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requirePerm(req.scope, req, res, "analytics", 1))) return
  const started = Date.now()
  const orderModule: any = req.scope.resolve(Modules.ORDER)
  const cartModule: any = req.scope.resolve(Modules.CART)
  const productModule: any = req.scope.resolve(Modules.PRODUCT)
  const [orders, carts, products] = await Promise.all([
    orderModule.listOrders({}, { take: 200, order: { created_at: "DESC" } }).catch(() => []),
    cartModule.listCarts({}, { take: 100, order: { created_at: "DESC" }, relations: ["items"] }).catch(() => []),
    productModule.listProducts({ status: "published" }, { take: 500, select: ["id"] }).catch(() => []),
  ])
  const today = new Date(); today.setHours(0, 0, 0, 0)
  res.json({
    ...liveStats(), ...powerStats(),
    db: {
      orders_total: orders.length,
      orders_today: orders.filter((o: any) => new Date(o.created_at) >= today).length,
      orders_unconfirmed: orders.filter((o: any) => ["new", "calling"].includes(o.metadata?.cod_stage || "new")).length,
      carts_recovery_due: carts.filter((c: any) => c.metadata?.recovery_due && !c.completed_at).length,
      carts_open: carts.filter((c: any) => !c.completed_at && c.items?.length).length,
      products_published: products.length,
    },
    engine: [
      { name: "Subscriber order.placed", detail: "COD pipeline: confirmation task, risk, WhatsApp queue, pixel log, loyalty", status: "active" },
      { name: "Job abandoned-cart-recovery", detail: "كل 30 دقيقة: تعليم السلال المتروكة > ساعة", status: "scheduled */30" },
      { name: "SSE live feed", detail: "/store/live/feed — طلبات مباشرة بلا إعادة تحميل", status: "active" },
      { name: "Instant search index", detail: "فهرس في الذاكرة، عربي/فرنسي، متسامح مع الأخطاء", status: "active" },
      { name: "Recommendations", detail: "صنف + ثمن قريب + الأكثر مشاهدة + جديد", status: "active" },
    ],
    took_ms: Date.now() - started,
  })
}
