import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { getRolesState, saveRolesState, myPerms, ROLE_MODULES, SUPER_EMAIL } from "../../../lib/roles"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { state } = await getRolesState(req.scope)
  const me = await myPerms(req.scope, req)
  let users: any[] = []
  try {
    const user: any = req.scope.resolve(Modules.USER)
    users = (await user.listUsers({}, { take: 100 })).map((u: any) => ({
      id: u.id, email: u.email, name: [u.first_name, u.last_name].filter(Boolean).join(" "),
      role_id: state.assignments?.[String(u.email).toLowerCase()] || null,
      super: String(u.email).toLowerCase() === SUPER_EMAIL,
    }))
  } catch { /* users optional */ }
  res.json({ roles: state.roles, assignments: state.assignments || {}, modules: ROLE_MODULES, users, me })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const me = await myPerms(req.scope, req)
  if ((me.perms.roles ?? 0) < 3) return res.status(403).json({ message: "permission denied: roles" })
  const b: any = req.body || {}
  const { state } = await getRolesState(req.scope)
  state.roles = state.roles || []; state.assignments = state.assignments || {}
  const cleanPerms = (p: any) => Object.fromEntries(ROLE_MODULES.map((m) =>
    [m, Math.min(3, Math.max(0, Number(p?.[m] || 0)))]))
  if (b.action === "save_role") {
    const name = String(b.name || "").trim()
    if (!name) return res.status(400).json({ message: "name required" })
    if (b.id) {
      const role = state.roles.find((r: any) => r.id === b.id)
      if (!role) return res.status(404).json({ message: "role not found" })
      role.name = name; role.perms = cleanPerms(b.perms)
    } else state.roles.push({ id: `role_${Date.now()}`, name, preset: false, perms: cleanPerms(b.perms) })
  } else if (b.action === "delete_role") {
    state.roles = state.roles.filter((r: any) => r.id !== b.id)
    for (const k of Object.keys(state.assignments)) if (state.assignments[k] === b.id) delete state.assignments[k]
  } else if (b.action === "assign") {
    const email = String(b.email || "").toLowerCase()
    if (!email || email === SUPER_EMAIL) return res.status(400).json({ message: "owner keeps full access" })
    if (b.role_id) state.assignments[email] = b.role_id; else delete state.assignments[email]
  } else return res.status(400).json({ message: "unknown action" })
  await saveRolesState(req.scope, state)
  res.json({ ok: true, roles: state.roles, assignments: state.assignments })
}
