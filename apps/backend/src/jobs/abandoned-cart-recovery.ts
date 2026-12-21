import { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { pushEvent, recordJob } from "../lib/node-power"

/**
 * Node cron: every 30 minutes, flag abandoned carts older than 1h as
 * recovery_due in metadata so the COD admin can WhatsApp them.
 * Never messages customers automatically.
 */
export default async function abandonedCartRecovery(container: MedusaContainer) {
  const started = Date.now()
  const cartModule: any = container.resolve(Modules.CART)
  const carts = await cartModule
    .listCarts({}, { take: 100, order: { created_at: "DESC" }, relations: ["items"] })
    .catch(() => [])
  const hourAgo = Date.now() - 60 * 60 * 1000
  let flagged = 0
  for (const cart of carts) {
    if (cart.completed_at || !(cart.items?.length > 0)) continue
    if (new Date(cart.created_at).getTime() > hourAgo) continue
    if (cart.metadata?.recovery_due) continue
    try {
      await cartModule.updateCarts(cart.id, {
        metadata: { ...(cart.metadata || {}), recovery_due: true, recovery_flagged_at: new Date().toISOString() },
      })
      flagged++
    } catch { /* keep going */ }
  }
  recordJob("abandoned-cart-recovery", `checked ${carts.length} carts, flagged ${flagged}`, Date.now() - started)
  if (flagged > 0) {
    pushEvent({ type: "cart" })
    console.log(`[lamsa-node] abandoned-cart recovery: flagged ${flagged} cart(s)`)
  }
}

export const config = {
  name: "abandoned-cart-recovery",
  schedule: "*/30 * * * *",
}
