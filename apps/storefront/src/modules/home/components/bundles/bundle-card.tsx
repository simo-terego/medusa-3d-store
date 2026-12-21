"use client"

import { addToCart, applyPromotions } from "@lib/data/cart"
import { BUNDLE_DISCOUNT_MAD, BUNDLE_PROMO_CODE } from "@lib/cod"
import { t } from "@lib/i18n"
import { driveImageUrl } from "@lib/util/drive-image"
import { notifyCartUpdated } from "@lib/util/cart-events"
import Image from "next/image"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"

export type BundleItem = {
  title: string
  handle: string
  thumbnail?: string | null
  price: number
  variants: { id: string; title: string; inStock: boolean }[]
}

/**
 * One bundle pair: size choice per product, real total = sum - 30 MAD.
 * Adding puts both variants in the cart and applies BUNDLE30, so the
 * cart/checkout discount line shows the same -30 (buyget promotion).
 */
export default function BundleCard({
  items,
  currentLocale,
}: {
  items: [BundleItem, BundleItem]
  currentLocale?: string | null
}) {
  const s = t(currentLocale)
  const router = useRouter()
  const countryCode = useParams().countryCode as string
  const [sel, setSel] = useState<[number, number]>([0, 0])
  const [busy, setBusy] = useState<"add" | "buy" | null>(null)
  const [added, setAdded] = useState(false)

  const sum = items[0].price + items[1].price
  const total = sum - BUNDLE_DISCOUNT_MAD
  const inStock = items.every((it, i) => it.variants[sel[i]]?.inStock)

  const addBundle = async () => {
    for (let i = 0; i < 2; i++) {
      const variantId = items[i].variants[sel[i]]?.id
      if (!variantId) return false
      await addToCart({ variantId, quantity: 1, countryCode })
    }
    await applyPromotions([BUNDLE_PROMO_CODE])
    notifyCartUpdated()
    return true
  }

  const handle = async (mode: "add" | "buy") => {
    setBusy(mode)
    try {
      if (await addBundle()) {
        if (mode === "buy") {
          router.push(`/${countryCode}/checkout`)
          return
        }
        setAdded(true)
        setTimeout(() => setAdded(false), 2500)
      }
    } catch {}
    setBusy(null)
  }

  return (
    <div className="rounded-3xl border border-[#ccff00]/40 bg-[#1a1a20] p-4 flex flex-col">
      <div className="grid grid-cols-2 gap-3">
        {items.map((it, i) => (
          <div key={it.handle}>
            <div className="relative aspect-[10/11] overflow-hidden rounded-2xl bg-[#22222a]">
              {it.thumbnail && (
                <Image
                  src={driveImageUrl(it.thumbnail, 400) ?? it.thumbnail}
                  alt={it.title}
                  fill
                  sizes="(max-width: 640px) 45vw, 220px"
                  className="object-cover object-top"
                />
              )}
            </div>
            <div className="mt-2 text-sm font-semibold text-[#f2f2f2] line-clamp-2 min-h-10">
              {it.title}
            </div>
            <div className="text-sm text-[#a7a7b3]">
              {it.price} {s.currencyMad}
            </div>
            <select
              aria-label={s.selectVariant}
              value={sel[i]}
              onChange={(e) => {
                const next = [...sel] as [number, number]
                next[i] = Number(e.target.value)
                setSel(next)
              }}
              className="mt-1 w-full rounded-md border border-[#30303a] bg-[#121216] px-2 py-1.5 text-sm text-[#f2f2f2]"
            >
              {it.variants.map((v, vi) => (
                <option key={v.id} value={vi} disabled={!v.inStock}>
                  {v.title}
                  {v.inStock ? "" : ` — ${s.outOfStock}`}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="rounded-full bg-[#ccff00] px-3 py-1 text-sm font-black text-black">
          {s.bundleSave} {BUNDLE_DISCOUNT_MAD} {s.currencyMad}
        </span>
        <div className="text-end">
          <span className="text-[#a7a7b3] line-through text-sm">
            {sum} {s.currencyMad}
          </span>{" "}
          <span className="text-xl font-black text-[#ccff00]">
            {total} {s.currencyMad}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <button
          type="button"
          disabled={!inStock || busy !== null}
          onClick={() => handle("add")}
          className="cj-btn h-10 rounded-md border border-[#ccff00] text-[#ccff00] text-sm font-bold disabled:opacity-40"
        >
          {busy === "add" ? "…" : added ? s.addedToCart : s.bundleAdd}
        </button>
        <button
          type="button"
          disabled={!inStock || busy !== null}
          onClick={() => handle("buy")}
          className="cj-btn h-10 rounded-md bg-[#ccff00] text-black text-sm font-black disabled:opacity-40"
        >
          {busy === "buy" ? "…" : s.bundleBuy}
        </button>
      </div>
    </div>
  )
}
