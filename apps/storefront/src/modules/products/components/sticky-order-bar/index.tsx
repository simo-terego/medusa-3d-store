"use client"

import { addToCart } from "@lib/data/cart"
import { t } from "@lib/i18n"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"

/**
 * Sticky mobile order bar (Simo 2026-12-21): price + order now +
 * WhatsApp, mobile only, on the product page.
 */
export default function StickyOrderBar({
  variantId,
  inStock,
  priceLabel,
  whatsappHref,
  currentLocale,
}: {
  variantId?: string
  inStock: boolean
  priceLabel: string
  whatsappHref: string
  currentLocale?: string | null
}) {
  const s = t(currentLocale)
  const router = useRouter()
  const countryCode = useParams().countryCode as string
  const [busy, setBusy] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const orderNow = async () => {
    if (!variantId || busy) return
    setBusy(true)
    try {
      await addToCart({ variantId, quantity: 1, countryCode })
      notifyCartUpdated()
      router.push(`/${countryCode}/checkout`)
      return
    } catch {}
    setBusy(false)
  }

  if (!mounted) return null
  return createPortal(
    <div
      data-testid="sticky-order-bar"
      className="fixed inset-x-0 bottom-0 z-[80] small:hidden border-t border-[#30303a] bg-[#121216]/95 backdrop-blur px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center gap-2">
        <div className="shrink-0 text-base font-black text-[#ccff00]">
          {priceLabel}
        </div>
        <button
          type="button"
          disabled={!inStock || !variantId || busy}
          onClick={orderNow}
          className="cj-btn h-11 flex-1 rounded-md bg-[#ccff00] text-black font-black disabled:opacity-40"
        >
          {busy ? "…" : inStock ? s.orderNowShort : s.outOfStock}
        </button>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          aria-label={s.whatsappOrder}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#25d366] text-xl"
        >
          💬
        </a>
      </div>
    </div>,
    document.body
  )
}
