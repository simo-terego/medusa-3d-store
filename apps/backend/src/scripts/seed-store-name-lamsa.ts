/**
 * Rename store to لمسة — LAMSA (admin sidebar store name).
 *   npx medusa exec ./src/scripts/seed-store-name-lamsa.ts
 */
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"

export default async function seedStoreNameLamsa({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const storeService: any = container.resolve(Modules.STORE)
  const stores = await storeService.listStores()
  if (stores[0]) {
    await storeService.updateStores(stores[0].id, { name: "لمسة — LAMSA" })
    logger.info(`Store renamed: ${stores[0].name} -> لمسة — LAMSA`)
  }
}
