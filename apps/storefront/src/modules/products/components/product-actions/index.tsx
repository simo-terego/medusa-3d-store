"use client"

import { addToCart } from "@lib/data/cart"
import { trackPixel } from "@lib/pixels"
import { useIntersection } from "@lib/hooks/use-in-view"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { isVariantInStock } from "@lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import Divider from "@modules/common/components/divider"
import OptionSelect from "@modules/products/components/product-actions/option-select"
const isEqual = (
  a: Record<string, string> | undefined,
  b: Record<string, string | undefined>
) =>
  !!a &&
  Object.keys(a).length === Object.keys(b).length &&
  Object.entries(a).every(([k, v]) => b[k] === v)
import { useParams, usePathname } from "next/navigation"
import { FormEvent, useEffect, useMemo, useRef, useState } from "react"
import ProductPrice from "../product-price"
import MobileActions from "./mobile-actions"
import { useRouter } from "next/navigation"
import { t } from "@lib/i18n"
import { isFreeShippingProduct, whatsappLink } from "@lib/cod"
import { cs } from "@lib/client-store"
import { getProductPrice } from "@lib/util/get-product-price"

type ProductActionsProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  disabled?: boolean
  currentLocale?: string | null
}

const optionsAsKeymap = (
  variantOptions: HttpTypes.StoreProductVariant["options"]
) => {
  return variantOptions?.reduce((acc: Record<string, string>, varopt) => {
    if (varopt.option_id) acc[varopt.option_id] = varopt.value
    return acc
  }, {})
}

const getDefaultVariant = (product: HttpTypes.StoreProduct) =>
  product.variants?.find(isVariantInStock) ?? product.variants?.[0]

export default function ProductActions({
  product,
  disabled,
  currentLocale,
}: ProductActionsProps) {
  const strings = t(currentLocale)
  const router = useRouter()
  const pathname = usePathname()
  // Preselected on the server so the form posts a valid variant without JavaScript.
  // The page is statically rendered, so `?v_id=` is applied after hydration.
  const [options, setOptions] = useState<Record<string, string | undefined>>(
    () => optionsAsKeymap(getDefaultVariant(product)?.options ?? null) ?? {}
  )
  const [isUrlVariantApplied, setIsUrlVariantApplied] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [added, setAdded] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [pageUrl, setPageUrl] = useState("")
  useEffect(() => setPageUrl(window.location.href), [])
  const countryCode = useParams().countryCode as string

  const selectedVariant = useMemo(() => {
    if (!product.variants || product.variants.length === 0) {
      return
    }

    return product.variants.find((v) => {
      const variantOptions = optionsAsKeymap(v.options)
      return isEqual(variantOptions, options)
    })
  }, [product.variants, options])

  // update the options when a variant is selected
  const setOptionValue = (optionId: string, value: string) => {
    setOptions((prev) => ({
      ...prev,
      [optionId]: value,
    }))
  }

  //check if the selected options produce a valid variant
  const isValidVariant = useMemo(() => {
    return product.variants?.some((v) => {
      const variantOptions = optionsAsKeymap(v.options)
      return isEqual(variantOptions, options)
    })
  }, [product.variants, options])

  useEffect(() => {
    const variantId = new URLSearchParams(window.location.search).get("v_id")
    const variant = product.variants?.find((v) => v.id === variantId)
    if (variant) {
      setOptions(optionsAsKeymap(variant.options) ?? {})
    }
    setIsUrlVariantApplied(true)
  }, [product.variants])

  useEffect(() => {
    if (!isUrlVariantApplied) {
      return
    }

    const params = new URLSearchParams(window.location.search)
    const value = isValidVariant ? selectedVariant?.id : null

    if (params.get("v_id") === value) {
      return
    }

    if (value) {
      params.set("v_id", value)
    } else {
      params.delete("v_id")
    }

    router.replace(pathname + "?" + params.toString())
  }, [selectedVariant, isValidVariant, isUrlVariantApplied])

  const inStock = useMemo(
    () => isVariantInStock(selectedVariant),
    [selectedVariant]
  )

  const actionsRef = useRef<HTMLDivElement>(null)

  const inView = useIntersection(actionsRef, "0px")

  // add the selected variant to the cart
  const handleAddToCart = async () => {
    if (!selectedVariant?.id) return false

    setIsAdding(true)
    try {
      trackPixel("AddToCart")
      await addToCart({
        variantId: selectedVariant.id,
        quantity,
        countryCode,
      })
      notifyCartUpdated()
      setAdded(true)
      setTimeout(() => setAdded(false), 2000)
      return true
    } catch {
      return false
    } finally {
      setIsAdding(false)
    }
  }

  // Buy now: add the selected variant, then straight to the
  // one-step COD checkout form.
  const handleBuyNow = async () => {
    if (!selectedVariant?.id) return
    setIsBuying(true)
    try {
      trackPixel("AddToCart")
      await addToCart({
        variantId: selectedVariant.id,
        quantity,
        countryCode,
      })
      notifyCartUpdated()
      router.push(`/${countryCode}/checkout`)
    } catch {
      setIsBuying(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    handleAddToCart()
  }

  return (
    <>
      <div className="flex flex-col gap-y-2" ref={actionsRef}>
        <form
          method="post"
          action={`/${countryCode}/cart/add`}
          onSubmit={handleSubmit}
          className="flex flex-col gap-y-2"
          {...{
            toolname: "add_to_cart",
            tooldescription:
              "Add the selected product variant to the shopping cart",
          }}
        >
          <input type="hidden" name="product_id" value={product.id} />
          <input
            type="hidden"
            name="variant_id"
            value={isValidVariant ? selectedVariant?.id ?? "" : ""}
          />
          <input type="hidden" name="quantity" value={quantity} />
          <ProductPrice product={product} variant={selectedVariant} locale={currentLocale} />
          {product.description && (
            <p className="text-[15px] leading-relaxed text-[#c9c9d1] whitespace-pre-line" data-testid="product-short-description">
              {product.description.length > 260
                ? product.description.slice(0, 260).trimEnd() + "…"
                : product.description}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {isFreeShippingProduct(product) && (
              <span className="rounded-full bg-[#ccff00] px-3 py-1 text-xs font-black text-black">
                {strings.freeShippingIncluded}
              </span>
            )}
            <span className="rounded-full border border-[#30303a] bg-[#1a1a20] px-3 py-1 text-xs font-semibold text-[#f2f2f2]">
              {strings.codBadge}
            </span>
          </div>
          <div>
            {(product.variants?.length ?? 0) > 1 && (
              <div className="flex flex-col gap-y-4">
                {(product.options || []).map((option) => {
                  return (
                    <div key={option.id}>
                      <OptionSelect
                        option={option}
                        current={options[option.id]}
                        updateOption={setOptionValue}
                        title={option.title ?? ""}
                        locale={currentLocale ?? undefined}
                        allowedValues={Array.from(new Set((product.variants||[]).flatMap(v=>(v.options||[]).filter(o=>o.option_id===option.id).map(o=>o.value))))}
                        name={`options[${option.id}]`}
                        data-testid="product-options"
                        disabled={!!disabled || isAdding}
                      />
                    </div>
                  )
                })}
                <Divider />
              </div>
            )}
          </div>

          {selectedVariant && isValidVariant && (
            <p
              className="text-small-regular text-ui-fg-subtle"
              data-testid="product-availability"
            >
              {inStock ? strings.inStock : strings.outOfStock}
            </p>
          )}

          <div className="flex items-center justify-between rounded-md border border-[#30303a] bg-[#1a1a20] px-2 h-11">
            <button type="button" aria-label="-" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="w-10 text-xl text-[#f2f2f2] hover:text-[#ccff00]">−</button>
            <span className="text-sm font-bold text-[#f2f2f2]" data-testid="product-quantity">{quantity}</span>
            <button type="button" aria-label="+" onClick={() => setQuantity((q) => Math.min(10, q + 1))} className="w-10 text-xl text-[#f2f2f2] hover:text-[#ccff00]">+</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="submit"
              disabled={
                !inStock ||
                !selectedVariant ||
                !!disabled ||
                isAdding ||
                isBuying ||
                !isValidVariant
              }
              className="cj-btn w-full h-11 px-2 rounded-md text-sm font-semibold border border-[#ccff00] text-[#ccff00] bg-transparent hover:bg-[#ccff00]/10 disabled:opacity-40 disabled:cursor-not-allowed"
              data-testid="add-product-button"
            >
              {!selectedVariant
                ? strings.selectVariant
                : !inStock || !isValidVariant
                ? strings.outOfStock
                : isAdding
                ? "…"
                : added
                ? strings.addedToCart
                : strings.addToCart}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={
                !inStock ||
                !selectedVariant ||
                !!disabled ||
                isAdding ||
                isBuying ||
                !isValidVariant
              }
              className="cj-btn w-full h-11 px-2 rounded-md text-sm font-semibold bg-[#ccff00] text-[#121216] disabled:opacity-40 disabled:cursor-not-allowed"
              data-testid="buy-now-button"
            >
              {!selectedVariant
                ? strings.selectVariant
                : !inStock || !isValidVariant
                ? strings.outOfStock
                : isBuying
                ? "…"
                : strings.buyNow}
            </button>
          </div>
        </form>
        <a
          href={whatsappLink(
            strings.whatsappProductMsg
              .replace("{title}", product.title)
              .replace(
                "{price}",
                getProductPrice({ product, variantId: selectedVariant?.id, locale: currentLocale })
                  .variantPrice?.calculated_price ??
                  getProductPrice({ product, locale: currentLocale }).cheapestPrice
                    ?.calculated_price ??
                  ""
              ) + (quantity > 1 ? ` × ${quantity}` : "")
          )}
          target="_blank"
          rel="noreferrer"
          data-testid="whatsapp-order-button"
          className="cj-btn cj-btn-wa flex h-12 items-center justify-center gap-2 rounded-md bg-[#ccff00] text-base font-black text-black"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg>
          {strings.whatsappOrder}
        </a>
        {selectedVariant && !inStock && (
          <a
            href={whatsappLink(cs(currentLocale).backInStockMsg.replace("{title}", product.title))}
            target="_blank"
            rel="noreferrer"
            data-testid="back-in-stock-button"
            className="flex h-11 items-center justify-center rounded-md border border-[#ccff00] text-sm font-black text-[#ccff00] hover:bg-[#ccff00]/10"
          >
            🔔 {cs(currentLocale).backInStock}
          </a>
        )}
        <div className="flex items-center gap-2" aria-label={strings.shareLabel}>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Facebook"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1877f2] text-white font-black"
          >
            f
          </a>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(product.title + " " + pageUrl)}`}
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25d366] text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg>
          </a>
        </div>
        <div className="rounded-2xl border border-[#30303a] bg-[#1a1a20] p-4 flex flex-col gap-2 text-sm">
          <div className="flex items-center gap-2 text-[#f2f2f2] font-bold"><span>🚚</span>{strings.deliveryEst}</div>
          <div className="text-[#a7a7b3]">📞 {strings.orderToday}</div>
          <div className="text-[#a7a7b3]">💵 {strings.trustCod} · {strings.trustFree}</div>
          <details className="group">
            <summary className="cursor-pointer font-bold text-[#ccff00] list-none">📏 {strings.sizeGuide}</summary>
            <p className="text-[#a7a7b3] mt-1">{strings.sizeGuideText}</p>
          </details>
        </div>
        <MobileActions
          product={product}
          variant={selectedVariant}
          options={options}
          updateOptions={setOptionValue}
          inStock={inStock}
          handleAddToCart={handleAddToCart}
          handleBuyNow={handleBuyNow}
          isAdding={isAdding}
          isBuying={isBuying}
          added={added}
          show={!inView}
          optionsDisabled={!!disabled || isAdding}
          currentLocale={currentLocale}
        />
      </div>
    </>
  )
}
