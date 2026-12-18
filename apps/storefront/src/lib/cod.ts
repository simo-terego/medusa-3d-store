/** Casa Jemla COD rules (from cod/Bagisto): config in one place. */
export const COD_ZONES = [
  { code: "casablanca", feeMad: 20, ar: "الدار البيضاء", fr: "Casablanca", en: "Casablanca" },
  { code: "big-cities", feeMad: 35, ar: "المدن الكبرى", fr: "Grandes villes", en: "Big cities" },
  { code: "north", feeMad: 40, ar: "الشمال", fr: "Nord", en: "North" },
  { code: "south", feeMad: 45, ar: "الجنوب", fr: "Sud", en: "South" },
] as const
export const FREE_SHIPPING_THRESHOLD_MAD = 300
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
