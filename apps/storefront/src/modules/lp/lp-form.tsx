"use client"

import { COD_CITIES } from "@lib/cod"
import { placeLpOrder } from "@lib/data/cart"
import { useStoreLocale } from "@lib/hooks/use-locale-strings"
import { useActionState, useState } from "react"

const T = {
  ar: {
    order: "اطلب دابا — الدفع عند الاستلام",
    name: "الاسم الكامل",
    phone: "رقم التيليفون (06/07)",
    city: "المدينة",
    quartier: "الحي / العنوان",
    size: "المقاس",
    qty: "الكمية",
    freeShip: "توصيل مجاني — داخل في الثمن",
    cod: "الدفع عند الاستلام",
    confirm: "كنتصلو بيك للتأكيد قبل الإرسال",
    exchange: "تبديل المقاس عبر واتساب",
    total: "المجموع عند الاستلام",
    error: "وقع مشكل، تأكد من المعلومات وعاود المحاولة",
    sending: "كنصيفط الطلب…",
  },
  fr: {
    order: "Commander — paiement à la livraison",
    name: "Nom complet",
    phone: "Téléphone (06/07)",
    city: "Ville",
    quartier: "Quartier / adresse",
    size: "Taille",
    qty: "Quantité",
    freeShip: "Livraison gratuite — incluse dans le prix",
    cod: "Paiement à la livraison",
    confirm: "Appel de confirmation avant l'envoi",
    exchange: "Échange de taille via WhatsApp",
    total: "Total à la livraison",
    error: "Un problème est survenu, vérifiez et réessayez",
    sending: "Envoi de la commande…",
  },
  en: {
    order: "Order now — cash on delivery",
    name: "Full name",
    phone: "Phone (06/07)",
    city: "City",
    quartier: "District / address",
    size: "Size",
    qty: "Quantity",
    freeShip: "Free delivery — included in price",
    cod: "Cash on delivery",
    confirm: "Confirmation call before dispatch",
    exchange: "Size exchange via WhatsApp",
    total: "Total on delivery",
    error: "Something went wrong, check and retry",
    sending: "Sending order…",
  },
}

type Variant = { id: string; title: string; price: number }

export default function LpForm({
  variants,
  countryCode,
  freeShipping,
}: {
  variants: Variant[]
  countryCode: string
  freeShipping: boolean
}) {
  const locale = useStoreLocale()
  const t = T[locale] ?? T.ar
  const [variantId, setVariantId] = useState(variants[0]?.id || "")
  const [qty, setQty] = useState(1)
  const [message, formAction, pending] = useActionState(placeLpOrder, null)
  const variant = variants.find((v) => v.id === variantId) ?? variants[0]
  const input =
    "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-white/40 outline-none focus:border-[#ccff00]"

  return (
    <form action={formAction} className="grid gap-3">
      <input type="hidden" name="variant_id" value={variantId} />
      <input type="hidden" name="country_code" value={countryCode} />
      <input type="hidden" name="locale" value={locale} />
      {variants.length > 1 && (
        <label className="grid gap-2">
          <span className="text-sm font-bold text-white/80">{t.size}</span>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                className={`rounded-full px-4 py-2 font-bold ${
                  v.id === variantId
                    ? "bg-[#ccff00] text-black"
                    : "border border-white/20 text-white"
                }`}
              >
                {v.title}
              </button>
            ))}
          </div>
        </label>
      )}
      <input
        name="shipping_address.first_name"
        required
        placeholder={t.name}
        className={input}
      />
      <input
        name="shipping_address.phone"
        required
        inputMode="tel"
        placeholder={t.phone}
        className={input}
      />
      <div className="grid grid-cols-2 gap-3">
        <select name="shipping_address.city" className={input} defaultValue={COD_CITIES[0].city}>
          {COD_CITIES.map((c) => (
            <option key={c.city} value={c.city} className="text-black">
              {c.city}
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
        placeholder={t.quartier}
        className={input}
      />
      <div className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
        <span className="text-white/70">{t.total}</span>
        <strong className="text-2xl text-[#ccff00]">
          {((variant?.price || 0) * qty).toLocaleString("fr-MA")} {t.currencyMad}
        </strong>
      </div>
      {!!message && <p className="text-red-400">{t.error}</p>}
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
    </form>
  )
}
