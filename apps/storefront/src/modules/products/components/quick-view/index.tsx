"use client"

import { addToCart } from "@lib/data/cart"
import { isFreeShippingProduct } from "@lib/cod"
import { t } from "@lib/i18n"
import { driveImageUrl } from "@lib/util/drive-image"
import { notifyCartUpdated } from "@lib/util/cart-events"
import Image from "next/image"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"

export type QuickViewProduct = {
  title: string
  handle: string
  priceLabel: string
  freeShipping: boolean
  images: string[]
  variants: { id: string; title: string; inStock: boolean }[]
}

/**
 * Quick view (Simo 2026-12-21): from any product card, a modal with
 * gallery, price, size choice and the two buttons — no page change.
 */
export default function QuickView({
  product,
  currentLocale,
}: {
  product: QuickViewProduct
  currentLocale?: string | null
}) {
  const s = t(currentLocale)
  const router = useRouter()
  const countryCode = useParams().countryCode as string
  const [open, setOpen] = useState(false)
  const [img, setImg] = useState(0)
  const firstInStock = Math.max(
    0,
    product.variants.findIndex((v) => v.inStock)
  )
  const [sel, setSel] = useState(firstInStock)
  const [busy, setBusy] = useState<"add" | "buy" | null>(null)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open])

  const variant = product.variants[sel]
  const add = async () => {
    if (!variant?.id) return false
    try {
      await addToCart({ variantId: variant.id, quantity: 1, countryCode })
      notifyCartUpdated()
      return true
    } catch {
      return false
    }
  }
  const handle = async (mode: "add" | "buy") => {
    setBusy(mode)
    if (await add()) {
      if (mode === "buy") {
        router.push(`/${countryCode}/checkout`)
        return
      }
      setAdded(true)
      setTimeout(() => setAdded(false), 2000)
    }
    setBusy(null)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="quick-view-button"
        className="cj-btn mt-1.5 flex h-8 w-full items-center justify-center rounded-md border border-[#30303a] text-xs font-semibold text-[#c9c9d1] hover:border-[#ccff00] hover:text-[#ccff00]"
      >
        👁 {s.quickView}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-end small:items-center justify-center bg-black/70 p-0 small:p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={product.title}
        >
          <div
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl small:rounded-3xl bg-[#1a1a20] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-black text-[#f2f2f2] leading-snug">
                {product.title}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={s.closeLabel}
                className="shrink-0 rounded-full border border-[#30303a] w-9 h-9 text-[#f2f2f2]"
              >
                ✕
              </button>
            </div>
            <div className="mt-3 grid small:grid-cols-2 gap-4">
              <div>
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#22222a]">
                  {product.images[img] && (
                    <Image
                      src={
                        driveImageUrl(product.images[img], 700) ??
                        product.images[img]
                      }
                      alt={product.title}
                      fill
                      sizes="(max-width: 640px) 92vw, 320px"
                      className="object-cover object-top"
                    />
                  )}
                  {product.freeShipping && (
                    <span className="absolute top-2 start-2 rounded-full bg-[#ccff00] text-black text-[11px] font-bold px-2 py-0.5">
                      {s.freeShippingIncluded}
                    </span>
                  )}
                </div>
                {product.images.length > 1 && (
                  <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                    {product.images.slice(0, 8).map((url, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setImg(i)}
                        className={`relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border-2 ${
                          i === img ? "border-[#ccff00]" : "border-transparent"
                        }`}
                      >
                        <Image
                          src={driveImageUrl(url, 160) ?? url}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover object-top"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-col">
                <div className="text-2xl font-black text-[#ccff00]">
                  {product.priceLabel}
                </div>
                <div className="mt-3 text-sm font-bold text-[#f2f2f2]">
                  {s.selectVariant}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.variants.map((v, i) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={!v.inStock}
                      onClick={() => setSel(i)}
                      className={`min-w-11 rounded-md border px-3 py-2 text-sm font-bold disabled:opacity-30 ${
                        i === sel
                          ? "border-[#ccff00] bg-[#ccff00] text-black"
                          : "border-[#30303a] text-[#f2f2f2]"
                      }`}
                    >
                      {v.title}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 mt-5">
                  <button
                    type="button"
                    disabled={!variant?.inStock || busy !== null}
                    onClick={() => handle("add")}
                    className="cj-btn h-11 rounded-md border border-[#ccff00] text-[#ccff00] font-bold disabled:opacity-40"
                  >
                    {busy === "add" ? "…" : added ? s.addedToCart : s.addToCart}
                  </button>
                  <button
                    type="button"
                    disabled={!variant?.inStock || busy !== null}
                    onClick={() => handle("buy")}
                    className="cj-btn h-11 rounded-md bg-[#ccff00] text-black font-black disabled:opacity-40"
                  >
                    {busy === "buy" ? "…" : s.buyNow}
                  </button>
                </div>
                <a
                  href={`/${countryCode}/products/${product.handle}`}
                  className="mt-3 text-center text-sm font-semibold text-[#a7a7b3] hover:text-[#ccff00]"
                >
                  {s.productDetails} ←
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export const toQuickViewProduct = (
  product: any,
  priceLabel: string,
  isVariantInStock: (v: any) => boolean
): QuickViewProduct => ({
  title: product.title,
  handle: product.handle,
  priceLabel,
  freeShipping: isFreeShippingProduct(product),
  images: [
    product.thumbnail,
    ...(product.images?.map((i: any) => i.url) ?? []),
  ].filter((u: any, i: number, a: any[]) => !!u && a.indexOf(u) === i),
  variants: (product.variants ?? []).map((v: any) => ({
    id: v.id,
    title: v.title ?? "",
    inStock: isVariantInStock(v),
  })),
})
