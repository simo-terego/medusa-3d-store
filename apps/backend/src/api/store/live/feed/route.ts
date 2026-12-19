import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { recentEvents, subscribe, liveStats } from "../../../../lib/node-power"

/**
 * Server-Sent Events live feed: real recent orders (anonymized: city +
 * product only, never names/phones) + new orders pushed the second they land.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  })
  const send = (event: string, data: any) => {
    try { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`) } catch { /* closed */ }
  }

  // Seed with real recent orders, anonymized.
  try {
    const orderModule: any = req.scope.resolve(Modules.ORDER)
    const orders = await orderModule.listOrders(
      {},
      { take: 8, order: { created_at: "DESC" }, relations: ["shipping_address", "items"] }
    ).catch(() => [])
    const seed = orders
      .filter((o: any) => o.metadata?.cod_stage !== "cancelled")
      .map((o: any) => ({
        type: "order",
        city: o.shipping_address?.city || "",
        product_title: o.items?.[0]?.title || o.items?.[0]?.product_title || "",
        at: new Date(o.created_at).getTime(),
      }))
      .filter((e: any) => e.product_title)
    send("seed", { events: [...recentEvents(5).filter((e) => e.type === "order"), ...seed].slice(0, 8), viewers_now: liveStats().viewers_now })
  } catch {
    send("seed", { events: recentEvents(8), viewers_now: liveStats().viewers_now })
  }

  const unsubscribe = subscribe((e) => send("live", e))
  const ping = setInterval(() => send("ping", { viewers_now: liveStats().viewers_now, at: Date.now() }), 20_000)
  req.on("close", () => {
    clearInterval(ping)
    unsubscribe()
  })
}
