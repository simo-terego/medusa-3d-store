/** LAMSA COD rules ported from cod/Bagisto. Single source of truth. */
export const COD_ZONES = [
  { code: "casablanca", name: "توصيل الدار البيضاء — الدفع عند الاستلام", feeMad: 20 },
  { code: "big-cities", name: "توصيل المدن الكبرى — الدفع عند الاستلام", feeMad: 35 },
  { code: "north", name: "توصيل الشمال — الدفع عند الاستلام", feeMad: 40 },
  { code: "south", name: "توصيل الجنوب — الدفع عند الاستلام", feeMad: 45 },
] as const
export const FREE_SHIPPING_THRESHOLD_MAD = 300
/** Bundle discount: keep in sync with storefront lib/cod.ts. */
export const BUNDLE_DISCOUNT_MAD = 30
export const BUNDLE_PROMO_CODE = "BUNDLE30"
export const BUNDLE_PRODUCT_HANDLES = [
  "stockdyali-10000073", "stockdyali-10000173",
  "stockdyali-10000186", "stockdyali-10000157",
  "stockdyali-10000199", "stockdyali-10000131",
]
export const STOCKDYALI_SHIPPING_OPTION = {
  code: "stockdyali-included",
  name: "التوصيل داخل في الثمن — Stock Dyali",
  feeMad: 0,
} as const
export const LOYALTY = { earnMadPerPoint: 10, pointsPer10Mad: 100 }
export const CONFIRMATION_STAGES = [
  "new", "calling", "confirmed", "ready_to_ship",
  "dispatched", "delivered", "returned", "cancelled",
] as const
export const normalizeMoroccanPhone = (raw: string) => {
  const d = raw.replace(/[\s-]/g, "").replace(/^(\+212|00212)/, "0")
  return /^0[67]\d{8}$/.test(d) ? d : null
}
