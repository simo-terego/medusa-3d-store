"use client"

import { addToCart } from "@lib/data/cart"
import { useIntersection } from "@lib/hooks/use-in-view"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { isVariantInStock } from "@lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import Divider from "@modules/common/components/divider"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import { isEqual } from "lodash"
import { useParams, usePathname } from "next/navigation"
import { FormEvent, useEffect, useMemo, useRef, useState } from "react"
import ProductPrice from "../product-price"
import MobileActions from "./mobile-actions"
import { useRouter } from "next/navigation"
import { t } from "@lib/i18n"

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
      await addToCart({
        variantId: selectedVariant.id,
        quantity: 1,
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
      await addToCart({
        variantId: selectedVariant.id,
        quantity: 1,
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
          <input type="hidden" name="quantity" value="1" />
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

          <ProductPrice product={product} variant={selectedVariant} locale={currentLocale} />

          {selectedVariant && isValidVariant && (
            <p
              className="text-small-regular text-ui-fg-subtle"
              data-testid="product-availability"
            >
              {inStock ? strings.inStock : strings.outOfStock}
            </p>
          )}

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
              className="w-full h-11 px-2 rounded-md text-sm font-semibold border border-[#ccff00] text-[#ccff00] bg-transparent hover:bg-[#ccff00]/10 transition disabled:opacity-40 disabled:cursor-not-allowed"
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
              className="w-full h-11 px-2 rounded-md text-sm font-semibold bg-[#ccff00] text-[#121216] hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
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
