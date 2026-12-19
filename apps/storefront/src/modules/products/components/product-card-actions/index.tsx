"use client"

import { addToCart } from "@lib/data/cart"
import { trackPixel } from "@lib/pixels"
import { t } from "@lib/i18n"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

type Props = {
  variantId?: string
  inStock: boolean
  currentLocale?: string | null
}

/**
 * Two compact actions on every product card (Simo, 2026-12-18):
 * add to cart (stays, shows confirmation) and buy now (adds, then
 * goes straight to the one-step COD checkout form).
 * Uses the first in-stock variant (default size/colour).
 */
export default function ProductCardActions({
  variantId,
  inStock,
  currentLocale,
}: Props) {
  const strings = t(currentLocale)
  const router = useRouter()
  const countryCode = useParams().countryCode as string
  const [busy, setBusy] = useState<"add" | "buy" | null>(null)
  const [added, setAdded] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    []
  )

  const disabled = !inStock || !variantId || busy !== null

  const add = async () => {
    if (!variantId) return false
    try {
      trackPixel("AddToCart")
      trackPixel("AddToCart")
      await addToCart({ variantId, quantity: 1, countryCode })
      notifyCartUpdated()
      return true
    } catch {
      return false
    }
  }

  const handleAdd = async () => {
    setBusy("add")
    if (await add()) {
      setAdded(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setAdded(false), 2000)
    }
    setBusy(null)
  }

  const handleBuyNow = async () => {
    setBusy("buy")
    if (await add()) {
      router.push(`/${countryCode}/checkout`)
      return
    }
    setBusy(null)
  }

  const base =
    "cj-btn h-8 px-1 rounded-md text-xs font-semibold leading-tight disabled:opacity-40 disabled:cursor-not-allowed"

  return (
    <div className="grid grid-cols-2 gap-1.5 mt-2">
      <button
        type="button"
        onClick={handleAdd}
        disabled={disabled}
        data-testid="card-add-to-cart-button"
        className={`${base} border border-[#ccff00] text-[#ccff00] bg-transparent hover:bg-[#ccff00]/10`}
      >
        {!inStock || !variantId
          ? strings.outOfStock
          : busy === "add"
          ? "…"
          : added
          ? strings.addedToCart
          : strings.addToCart}
      </button>
      <button
        type="button"
        onClick={handleBuyNow}
        disabled={disabled}
        data-testid="card-buy-now-button"
        className={`${base} bg-[#ccff00] text-[#121216]`}
      >
        {!inStock || !variantId
          ? strings.outOfStock
          : busy === "buy"
          ? "…"
          : strings.buyNow}
      </button>
    </div>
  )
}
