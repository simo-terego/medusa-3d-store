"use client"

import { COD_CITIES, FREE_SHIPPING_THRESHOLD_MAD, zoneForCity } from "@lib/cod"
import { placeLpOrder } from "@lib/data/cart"
import { useStoreLocale } from "@lib/hooks/use-locale-strings"
import { useActionState, useState } from "react"

const T = {
  ar: {
    order: "اطلب دابا — الدفع عند الاستلام",
    orderShort: "اطلب دابا",
    name: "الاسم الكامل",
    phone: "رقم التيليفون (06/07)",
    city: "المدينة",
    quartier: "الحي / العنوان",
    size: "المقاس",
    qty: "الكمية",
    freeShip: "توصيل مجاني — داخل في الثمن",
    ship: "التوصيل",
    cod: "الدفع عند الاستلام",
    confirm: "كنتصلو بيك للتأكيد قبل الإرسال",
    exchange: "تبديل المقاس عبر واتساب",
    subtotal: "المنتج",
    total: "المجموع عند الاستلام",
    currencyMad: "د.م.",
    soldOut: "سالا",
    error: "وقع مشكل، تأكد من المعلومات وعاود المحاولة",
    sending: "كنصيفط الطلب…",
    heading: "اطلب مباشرة من هنا",
    sub: "عمّر المعلومات وكنتصلو بيك للتأكيد، الدفع عند الاستلام",
  },
  fr: {
    order: "Commander — paiement à la livraison",
    orderShort: "Commander",
    name: "Nom complet",
    phone: "Téléphone (06/07)",
    city: "Ville",
    quartier: "Quartier / adresse",
    size: "Taille",
    qty: "Quantité",
    freeShip: "Livraison gratuite — incluse dans le prix",
    ship: "Livraison",
    cod: "Paiement à la livraison",
    confirm: "Appel de confirmation avant l'envoi",
    exchange: "Échange de taille via WhatsApp",
    subtotal: "Produit",
    total: "Total à la livraison",
    currencyMad: "DH",
    soldOut: "Épuisé",
    error: "Un problème est survenu, vérifiez et réessayez",
    sending: "Envoi de la commande…",
    heading: "Commandez directement ici",
    sub: "Remplissez le formulaire, appel de confirmation, paiement à la livraison",
  },
  en: {
    order: "Order now — cash on delivery",
    orderShort: "Order now",
    name: "Full name",
    phone: "Phone (06/07)",
    city: "City",
    quartier: "District / address",
    size: "Size",
    qty: "Quantity",
    freeShip: "Free delivery — included in price",
    ship: "Delivery",
    cod: "Cash on delivery",
    confirm: "Confirmation call before dispatch",
    exchange: "Size exchange via WhatsApp",
    subtotal: "Product",
    total: "Total on delivery",
    currencyMad: "MAD",
    soldOut: "Sold out",
    error: "Something went wrong, check and retry",
    sending: "Sending order…",
    heading: "Order directly here",
    sub: "Fill in the form, confirmation call, cash on delivery",
  },
}

export type LpVariant = {
  id: string
  title: string
  price: number
  originalPrice?: number
  available?: boolean
}

export default function LpForm({
  variants,
  countryCode,
  freeShipping,
  initialLocale,
  attribution,
  handle,
  embedded = false,
}: {
  variants: LpVariant[]
  countryCode: string
  freeShipping: boolean
  /** Server-resolved locale (?lang=fr wins over cookie; ar default). */
  initialLocale?: "ar" | "fr" | "en"
  /** Sanitized UTM params from the ad URL, stored on cart -> order metadata. */
  attribution?: Record<string, string>
  handle?: string
  /** Product-page embed: heading shown, no fixed sticky bar (page has its own). */
  embedded?: boolean
}) {
  const cookieLocale = useStoreLocale()
  const locale = initialLocale ?? cookieLocale
  const t = T[locale] ?? T.ar
  const firstAvailable = variants.find((v) => v.available !== false) ?? variants[0]
  const [variantId, setVariantId] = useState(firstAvailable?.id || "")
  const [qty, setQty] = useState(1)
  const [city, setCity] = useState(COD_CITIES[0].city)
  const [message, formAction, pending] = useActionState(placeLpOrder, null)
  const variant = variants.find((v) => v.id === variantId) ?? variants[0]
  const subtotal = (variant?.price || 0) * qty
  // Affiliate products: delivery already included (0). Others: city zone
  // fee, free over the threshold — mirrors placeCodOrder exactly.
  const shipping =
    freeShipping || subtotal > FREE_SHIPPING_THRESHOLD_MAD
      ? 0
      : zoneForCity(city).feeMad
  const total = subtotal + shipping
  const fmt = (n: number) => `${n.toLocaleString("fr-MA")} ${t.currencyMad}`
  const input =
    "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-white/40 outline-none focus:border-[#ccff00]"

  return (
    <form action={formAction} className="lamsa-cod-form grid gap-3" id={embedded ? "product-order-form" : "lp-order-form"}>
      <input type="hidden" name="variant_id" value={variantId} />
      <input type="hidden" name="country_code" value={countryCode} />
      <input type="hidden" name="locale" value={locale} />
      {handle && <input type="hidden" name="lp_handle" value={handle} />}
      {embedded && <input type="hidden" name="order_source" value="product" />}
      {embedded && (
        <div>
          <h2 className="text-xl font-black text-white">{t.heading}</h2>
          <p className="mt-1 text-sm text-white/60">{t.sub}</p>
        </div>
      )}
      {Object.entries(attribution || {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {variants.length > 1 && (
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-bold text-white/80">{t.size}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => {
              const disabled = v.available === false
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={v.id === variantId}
                  onClick={() => setVariantId(v.id)}
                  className={`rounded-full px-4 py-2 font-bold ${
                    v.id === variantId
                      ? "bg-[#ccff00] text-black"
                      : "border border-white/20 text-white"
                  } ${disabled ? "cursor-not-allowed opacity-40 line-through" : ""}`}
                >
                  {v.title}
                  {disabled ? ` · ${t.soldOut}` : ""}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}
      <input
        name="shipping_address.first_name"
        required
        autoComplete="name"
        placeholder={t.name}
        className={input}
      />
      <input
        name="shipping_address.phone"
        required
        inputMode="tel"
        autoComplete="tel"
        title={t.phone}
        pattern="[+0-9][0-9 .\-]{8,14}"
        placeholder={t.phone}
        className={input}
      />
      <div className="grid grid-cols-2 gap-3">
        <select
          name="shipping_address.city"
          className={input}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          aria-label={t.city}
        >
          {COD_CITIES.map((c) => (
            <option key={c.city} value={c.city} className="text-black">
              {c.city}
              {!freeShipping ? ` · ${zoneForCity(c.city).feeMad} ${t.currencyMad}` : ""}
            </option>
          ))}
        </select>
        <select
          name="quantity"
          className={input}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          aria-label={t.qty}
        >
          {[1, 2, 3].map((n) => (
            <option key={n} value={n} className="text-black">
              {t.qty}: {n}
            </option>
          ))}
        </select>
      </div>
      <input
        name="shipping_address.address_1"
        required
        autoComplete="street-address"
        placeholder={t.quartier}
        className={input}
      />
      <div className="grid gap-1 rounded-xl bg-white/5 px-4 py-3 text-sm">
        <div className="flex items-center justify-between text-white/70">
          <span>
            {t.subtotal}
            {variant ? ` · ${variant.title}` : ""} ×{qty}
          </span>
          <span>{fmt(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between text-white/70">
          <span>{t.ship}</span>
          <span className={shipping === 0 ? "font-bold text-[#ccff00]" : ""}>
            {shipping === 0 ? t.freeShip : fmt(shipping)}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 pt-2">
          <span className="text-white/70">{t.total}</span>
          <strong className="text-2xl text-[#ccff00]">{fmt(total)}</strong>
        </div>
      </div>
      {!!message && (
        <p className="text-red-400" role="alert">
          {typeof message === "string" && message !== "generic" ? message : t.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || !variantId}
        className="rounded-2xl bg-[#ccff00] px-6 py-4 text-lg font-black text-black transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? t.sending : t.order}
      </button>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-white/70">
        {freeShipping && <span>🚚 {t.freeShip}</span>}
        <span>💵 {t.cod}</span>
        <span>📞 {t.confirm}</span>
        <span>↩️ {t.exchange}</span>
      </div>

      {/* Sticky order bar: price + submit always reachable on ad traffic. */}
      {!embedded && (
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#121216]/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-xs text-white/60">
              {variant?.title}
              {shipping === 0 ? ` · ${t.freeShip}` : ` · ${t.ship} ${fmt(shipping)}`}
            </div>
            <strong className="text-xl font-black text-[#ccff00]">{fmt(total)}</strong>
          </div>
          <button
            type="submit"
            disabled={pending || !variantId}
            className="shrink-0 rounded-2xl bg-[#ccff00] px-6 py-3 font-black text-black transition hover:brightness-110 disabled:opacity-60"
          >
            {pending ? t.sending : t.orderShort}
          </button>
        </div>
      </div>
      )}
    </form>
  )
}
