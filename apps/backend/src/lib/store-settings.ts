import { Modules } from "@medusajs/framework/utils"

export const DEFAULT_SETTINGS: Record<string, any> = {
  announcement_ar: "الدفع عند الاستلام في المغرب كامل",
  announcement_fr: "Paiement à la livraison partout au Maroc",
  announcement_cta_ar: "اطلب دابا",
  announcement_cta_fr: "Commander",
  whatsapp: "212664880065",
  store_name_ar: "لمسة",
  store_name_fr: "LAMSA",
  hero_note_ar: "",
  hero_note_fr: "",
  free_shipping_threshold_mad: 300,
  accent_color: "#ccff00",
  languages: ["ar", "fr"],
  show_live_activity: true,
  show_hero_3d: true,
  meta_pixel_id: "",
  google_tag_id: "",
  tiktok_pixel_id: "",
  seller_name: "", seller_address: "", seller_ice: "", seller_rc: "", seller_tva_id: "", seller_tva_rate: 0,
}

export async function getSettings(scope: any) {
  const store: any = scope.resolve(Modules.STORE)
  const stores = await store.listStores()
  const saved = stores?.[0]?.metadata?.lamsa_settings || {}
  return { ...DEFAULT_SETTINGS, ...saved }
}

export async function saveSettings(scope: any, patch: Record<string, any>) {
  const store: any = scope.resolve(Modules.STORE)
  const stores = await store.listStores()
  if (!stores?.length) throw new Error("No store")
  const current = await getSettings(scope)
  const next = { ...current }
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    if (patch[k] !== undefined) next[k] = patch[k]
  }
  await store.updateStores(stores[0].id, {
    metadata: { ...(stores[0].metadata || {}), lamsa_settings: next },
  })
  return next
}
