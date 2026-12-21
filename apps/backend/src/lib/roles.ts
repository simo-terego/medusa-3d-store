import { Modules } from "@medusajs/framework/utils"

/** Bagisto-style ACL for LAMSA admin: role -> module -> level
 * 0 none, 1 read, 2 read+write, 3 read+write+edit/delete. */
export const ROLE_MODULES = [
  "dashboard", "orders", "pos", "alerts", "profits", "ops", "products_stock", "customers",
  "analytics", "sync", "store_settings", "pixels", "roles",
  "medusa_products", "inventory", "medusa_customers", "promotions", "price_lists", "settings",
] as const
export const SUPER_EMAIL = "admin@squidlux.local"
const all = (level: number) => Object.fromEntries(ROLE_MODULES.map((m) => [m, level]))
export const PRESET_ROLES = [
  { id: "preset_manager", name: "مدير", preset: true, perms: all(3) },
  { id: "preset_confirmer", name: "مؤكد طلبات", preset: true,
    perms: { ...all(0), dashboard: 1, orders: 3, alerts: 2, customers: 1, ops: 2 } },
  { id: "preset_cashier", name: "كاشير POS", preset: true,
    perms: { ...all(0), pos: 2, orders: 1, products_stock: 1, ops: 1 } },
  { id: "preset_viewer", name: "مشاهد", preset: true, perms: all(1) },
]
export async function getRolesState(scope: any) {
  const store: any = scope.resolve(Modules.STORE)
  const stores = await store.listStores()
  const saved = stores?.[0]?.metadata?.lamsa_roles
  const state = saved?.roles?.length ? saved : { roles: PRESET_ROLES, assignments: {} }
  return { store, row: stores?.[0], state }
}
export async function saveRolesState(scope: any, state: any) {
  const { store, row } = await getRolesState(scope)
  await store.updateStores(row.id, { metadata: { ...(row.metadata || {}), lamsa_roles: state } })
}
export async function currentEmail(scope: any, req: any): Promise<string> {
  try {
    const actorId = req.auth_context?.actor_id
    if (!actorId) return ""
    const user: any = scope.resolve(Modules.USER)
    const u = await user.retrieveUser(actorId).catch(() => null)
    return String(u?.email || "").toLowerCase()
  } catch { return "" }
}
/** Unassigned users and the owner keep full access — nobody locks himself out. */
export async function myPerms(scope: any, req: any) {
  const email = await currentEmail(scope, req)
  const { state } = await getRolesState(scope)
  if (!email || email === SUPER_EMAIL || !state.assignments?.[email])
    return { email, role: null, full: true, perms: all(3) }
  const role = (state.roles || []).find((r: any) => r.id === state.assignments[email])
  if (!role) return { email, role: null, full: true, perms: all(3) }
  return { email, role, full: false, perms: { ...all(0), ...(role.perms || {}) } }
}
export async function requirePerm(scope: any, req: any, res: any, module: string, level: number) {
  const me = await myPerms(scope, req)
  if ((me.perms[module] ?? 0) >= level) return me
  res.status(403).json({ message: `permission denied: ${module}` })
  return null
}
