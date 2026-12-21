/** LAMSA COD rules (from cod/Bagisto): config in one place. */
export const COD_ZONES = [
  { code: "casablanca", feeMad: 20, ar: "الدار البيضاء", fr: "Casablanca", en: "Casablanca" },
  { code: "big-cities", feeMad: 35, ar: "المدن الكبرى", fr: "Grandes villes", en: "Big cities" },
  { code: "north", feeMad: 40, ar: "الشمال", fr: "Nord", en: "North" },
  { code: "south", feeMad: 45, ar: "الجنوب", fr: "Sud", en: "South" },
] as const
export const FREE_SHIPPING_THRESHOLD_MAD = 300
/** Bundle pairs (Simo 2026-12-21): buying both products of a pair
 * takes BUNDLE_DISCOUNT_MAD off in the cart via the BUNDLE30 buyget
 * promotion (seed-cod-features). Change the amount here AND in
 * apps/backend/src/lib/cod-config.ts, then re-run the seed. */
export const BUNDLE_DISCOUNT_MAD = 30
export const BUNDLE_PROMO_CODE = "BUNDLE30"
export const BUNDLE_PAIRS: [string, string][] = [
  ["stockdyali-10000073", "stockdyali-10000173"],
  ["stockdyali-10000186", "stockdyali-10000157"],
  ["stockdyali-10000199", "stockdyali-10000131"],
]
/** Checkout cities -> COD zone. Unknown city defaults to big-cities (35). */
export const COD_CITIES: { city: string; zone: string }[] = [
  { city: "الدار البيضاء", zone: "casablanca" },
  { city: "المحمدية", zone: "casablanca" },
  { city: "الرباط", zone: "big-cities" },
  { city: "سلا", zone: "big-cities" },
  { city: "مراكش", zone: "big-cities" },
  { city: "أكادير", zone: "big-cities" },
  { city: "فاس", zone: "big-cities" },
  { city: "مكناس", zone: "big-cities" },
  { city: "طنجة", zone: "north" },
  { city: "تطوان", zone: "north" },
  { city: "وجدة", zone: "north" },
  { city: "العيون", zone: "south" },
  { city: "الداخلة", zone: "south" },
  { city: "مدينة أخرى", zone: "big-cities" },
]
export const zoneForCity = (city?: string | null) =>
  COD_ZONES.find(
    (z) => z.code === COD_CITIES.find((c) => c.city === city)?.zone
  ) ?? COD_ZONES[1]
export const LOYALTY_EARN_MAD_PER_POINT = 10 // 1 point / 10 MAD delivered
export const LOYALTY_POINTS_PER_10_MAD = 100 // 100 points = 10 MAD
export const loyaltyPointsFor = (totalMad: number) =>
  Math.floor(Math.max(0, totalMad) / LOYALTY_EARN_MAD_PER_POINT)
export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212664880065"
export const whatsappLink = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
/** Moroccan mobile: 06/07 + 8 digits (accepts +212/00212/spaces). */
export const normalizeMoroccanPhone = (raw: string) => {
  const d = raw.replace(/[\s-]/g, "").replace(/^(\+212|00212)/, "0")
  return /^0[67]\d{8}$/.test(d) ? d : null
}
export const phoneRiskFlag = (raw: string): "ok" | "invalid" | "suspicious" => {
  const n = normalizeMoroccanPhone(raw)
  if (!n) return "invalid"
  if (/(\d)\1{6,}/.test(n) || n.endsWith("000000")) return "suspicious"
  return "ok"
}
export const CONFIRMATION_STAGES = [
  "new", "calling", "confirmed", "ready_to_ship",
  "dispatched", "delivered", "returned", "cancelled",
] as const

/** Affiliate delivery is included in product price (Stock Dyali + COD
 * Outfit/BROXE/AZClassic/Samara): free-shipping-only cart ships 0. */
export const isFreeShippingProduct = (product: any) =>
  product?.metadata?.free_shipping === "true" ||
  product?.metadata?.free_shipping === true ||
  product?.metadata?.shipping_included === "true"
export const isStockDyaliItem = (item: any) => {
  const product = item?.product ?? {}
  const metadata = product.metadata ?? {}
  return (
    isFreeShippingProduct(product) ||
    String(product.handle ?? "").startsWith("stockdyali-") ||
    String(item?.variant?.sku ?? "").startsWith("SD-") ||
    metadata.affiliate_platform === "Stock Dyali" ||
    Boolean(metadata.stockdyali_sku) ||
    String(metadata.supplier ?? "").includes("Stock Dyali")
  )
}
export const isFreeShippingOnlyCart = (items?: any[] | null) =>
  Boolean(items?.length) && items!.every(isStockDyaliItem)
/** @deprecated alias: now covers all affiliate free-shipping products. */
export const isStockDyaliOnlyCart = isFreeShippingOnlyCart
