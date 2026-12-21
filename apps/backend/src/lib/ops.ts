import { Modules } from "@medusajs/framework/utils"
import { DEFAULT_RECOVERY, sanitizeRecoveryConfig } from "./cod-growth"
import { currentEmail } from "./roles"

/** LAMSA operations state (dispatch batches, cash versements, audit log,
 * customer blacklist/notes, WhatsApp templates) kept in store metadata —
 * no migration needed, survives restarts, one JSON document. */
/** One editable WhatsApp template per COD stage + cart recovery.
 * Placeholders: {name} {id} {total} {city} {items} {phone} {code} {link} {discount} */
export const DEFAULT_TEMPLATES = {
  confirm: "سلام {name}، معاك لمسة. الطلب #{id} بمبلغ {total}، الدفع عند الاستلام. واش نأكدو الطلب؟",
  callback: "سلام {name}، معاك لمسة بخصوص الطلب #{id}. عيطنا ليك وما جاوبتيش، واش نأكدو الطلب؟",
  confirmed: "سلام {name}، تأكد الطلب #{id} بمبلغ {total}. غادي نصيفطوه ليك، والدفع عند الاستلام.",
  ready: "سلام {name}، الطلب #{id} جاهز وغادي يتصيفط اليوم. الدفع عند الاستلام {total}.",
  shipped: "سلام {name}، الطلب #{id} تصيفط وغادي يوصلك في 24–48 ساعة. الدفع عند الاستلام.",
  delivered: "سلام {name}، شكراً على ثقتك في لمسة! إلا عجبك المنتج، مرحبا بيك في أي وقت.",
  returned: "سلام {name}، الطلب #{id} رجع لينا. إلا بغيتي نعاودو نصيفطوه ولا نبدلو المقاس، جاوبنا هنا.",
  cancelled: "سلام {name}، تلغى الطلب #{id}. إلا بغيتي تعاود تطلب، مرحبا بيك في أي وقت.",
  recovery: "سلام {name}، معاك لمسة. خليتي {items} في السلة. كمّل الطلب من هنا: {link} واستعمل كود {code} باش تنقص {discount}. الدفع عند الاستلام.",
}
const empty = () => ({ batches: [], versements: [], audit: [], blacklist: {}, customer_notes: {}, templates: { ...DEFAULT_TEMPLATES }, contacted_carts: {}, recovery: { ...DEFAULT_RECOVERY }, recovery_carts: {} })

export async function getOpsState(scope: any) {
  const store: any = scope.resolve(Modules.STORE)
  const stores = await store.listStores()
  const row = stores?.[0]
  const saved = row?.metadata?.lamsa_ops
  const state = saved
    ? { ...empty(), ...saved, templates: { ...DEFAULT_TEMPLATES, ...(saved.templates || {}) },
        recovery: sanitizeRecoveryConfig(saved.recovery || DEFAULT_RECOVERY),
        recovery_carts: saved.recovery_carts || {} }
    : empty()
  return { store, row, state }
}
export async function saveOpsState(scope: any, state: any) {
  const { store, row } = await getOpsState(scope)
  await store.updateStores(row.id, { metadata: { ...(row.metadata || {}), lamsa_ops: state } })
}
/** Append an audit entry (capped) and persist. Returns the state. */
export async function audit(scope: any, req: any, action: string, detail: string, state?: any) {
  const ops = state || (await getOpsState(scope)).state
  const actor = (await currentEmail(scope, req)) || "admin"
  ops.audit = [{ at: new Date().toISOString(), actor, action, detail }, ...(ops.audit || [])].slice(0, 300)
  await saveOpsState(scope, ops)
  return ops
}
export const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
