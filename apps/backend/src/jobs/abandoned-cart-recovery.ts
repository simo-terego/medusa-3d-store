import { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { pushEvent, recordJob } from "../lib/node-power"

/**
 * Node cron: every 30 minutes, flag abandoned carts older than 1h as
 * recovery_due in metadata so the COD admin recovery queue can WhatsApp
 * them (with the configured promo + resume link). Also stamps carts that
 * completed after being flagged/contacted as recovered.
 * Never messages customers automatically — sending is always manual.
 */
export default async function abandonedCartRecovery(container: MedusaContainer) {
  const started = Date.now()
  const cartModule: any = container.resolve(Modules.CART)
  const carts = await cartModule
    .listCarts({}, { take: 200, order: { created_at: "DESC" }, relations: ["items"] })
    .catch(() => [])
  const hourAgo = Date.now() - 60 * 60 * 1000
  let flagged = 0
  let recovered = 0
  for (const cart of carts) {
    if (!(cart.items?.length > 0)) continue
    const md = cart.metadata || {}
    // Completed after recovery flag/contact => recovered (real proof).
    if (cart.completed_at) {
      if (
        (md.recovery_due || md.recovery_contacted_at || md.recovery_status === "contacted") &&
        md.recovery_status !== "recovered"
      ) {
        try {
          await cartModule.updateCarts(cart.id, {
            metadata: {
              ...md,
              recovery_status: "recovered",
              recovery_recovered_at: cart.completed_at,
            },
          })
          recovered++
        } catch { /* keep going */ }
      }
      continue
    }
    if (new Date(cart.created_at).getTime() > hourAgo) continue
    if (md.recovery_due) continue
    // Already contacted/recovered by admin: do not re-queue as new.
    if (md.recovery_status === "contacted" || md.recovery_status === "recovered") continue
    try {
      await cartModule.updateCarts(cart.id, {
        metadata: {
          ...md,
          recovery_due: true,
          recovery_status: "pending",
          recovery_flagged_at: new Date().toISOString(),
        },
      })
      flagged++
    } catch { /* keep going */ }
  }
  recordJob(
    "abandoned-cart-recovery",
    `checked ${carts.length} carts, flagged ${flagged}, recovered ${recovered}`,
    Date.now() - started
  )
  if (flagged > 0 || recovered > 0) {
    pushEvent({ type: "cart" })
    console.log(
      `[lamsa-node] abandoned-cart recovery: flagged ${flagged}, recovered ${recovered}`
    )
  }
}

export const config = {
  name: "abandoned-cart-recovery",
  schedule: "*/30 * * * *",
}
