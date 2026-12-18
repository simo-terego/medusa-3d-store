"use client"
import { setShippingMethod } from "@lib/data/cart"
import { convertToLocale } from "@lib/util/money"
import { CheckCircleSolid } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import ErrorMessage from "@modules/checkout/components/error-message"
import Divider from "@modules/common/components/divider"
import { Button, clx, Heading, Text } from "@modules/common/components/ui"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { COD_ZONES, FREE_SHIPPING_THRESHOLD_MAD, zoneForCity } from "@lib/cod"
import { useLocaleStrings, useStoreLocale } from "@lib/hooks/use-locale-strings"

type ShippingProps = {
  cart: HttpTypes.StoreCart
  availableShippingMethods: HttpTypes.StoreCartShippingOption[] | null
}

/** Zone of a shipping option, from its code/name, else its price. */
function optionZone(option: HttpTypes.StoreCartShippingOption) {
  const raw = `${option.name ?? ""} ${(option as { type?: { code?: string; label?: string } }).type?.code ?? ""} ${(option as { type?: { label?: string } }).type?.label ?? ""}`.toLowerCase()
  return (
    COD_ZONES.find((z) => raw.includes(z.code)) ||
    COD_ZONES.find((z) => raw.includes(z.ar)) ||
    COD_ZONES.find((z) => z.feeMad === option.amount)
  )
}

/**
 * No shipping choices (Simo: "blash had ikhtiyarat"): the zone option is
 * auto-selected from the city entered in the short form (unknown city ->
 * big-cities 35). Free shipping over 300 MAD is a real automatic backend
 * promotion, so the cart/order total reflects 0.
 */
const Shipping: React.FC<ShippingProps> = ({
  cart,
  availableShippingMethods,
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const strings = useLocaleStrings()
  const locale = useStoreLocale()
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const isOpen = searchParams.get("step") === "delivery"

  const zone = zoneForCity(cart.shipping_address?.city)
  const methods = (availableShippingMethods ?? []).filter(
    (sm) =>
      (sm as unknown as { service_zone?: { fulfillment_set?: { type?: string } } })
        .service_zone?.fulfillment_set?.type !== "pickup"
  )
  const target =
    methods.find((m) => optionZone(m)?.code === zone.code) ??
    methods.find((m) => m.amount === zone.feeMad) ??
    methods[0]
  const currentId = cart.shipping_methods?.at(-1)?.shipping_option_id
  const freeShipping = (cart.item_subtotal ?? 0) > FREE_SHIPPING_THRESHOLD_MAD
  const priceLabel = freeShipping
    ? strings.freeShipping
    : convertToLocale({
        amount: target?.amount ?? zone.feeMad,
        currency_code: cart.currency_code,
      })
  const summaryLine = `${strings.shipping}: ${zone[locale]} — ${priceLabel} · ${strings.cod} 24–48 ${locale === "ar" ? "ساعة" : "h"}`

  const applyingRef = useRef<string | null>(null)
  useEffect(() => {
    if (!target || currentId === target.id || applyingRef.current === target.id) {
      return
    }
    applyingRef.current = target.id
    setIsLoading(true)
    setError(null)
    setShippingMethod({ cartId: cart.id, shippingMethodId: target.id })
      .catch((err) => setError(err.message))
      .finally(() => {
        setIsLoading(false)
        applyingRef.current = null
      })
  }, [cart.id, currentId, target])

  useEffect(() => {
    setError(null)
  }, [isOpen])

  return (
    <div className="bg-[#1a1a20]">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className={clx(
            "flex flex-row text-3xl-regular gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none":
                !isOpen && cart.shipping_methods?.length === 0,
            }
          )}
        >
          {strings.delivery}
          {!isOpen && (cart.shipping_methods?.length ?? 0) > 0 && (
            <CheckCircleSolid />
          )}
        </Heading>
        {!isOpen && cart?.shipping_address && cart?.email && (
          <Text>
            <button
              onClick={() =>
                router.push(pathname + "?step=delivery", { scroll: false })
              }
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              data-testid="edit-delivery-button"
            >
              {strings.edit}
            </button>
          </Text>
        )}
      </div>
      <p
        className="txt-medium text-[#f2f2f2] bg-[#22222a] border border-[#30303a] rounded-rounded px-6 py-4"
        data-testid="shipping-auto-summary"
      >
        {summaryLine}
      </p>
      {isOpen && (
        <div className="mt-6">
          <ErrorMessage
            error={error}
            data-testid="delivery-option-error-message"
          />
          <Button
            size="large"
            onClick={() =>
              router.push(pathname + "?step=payment", { scroll: false })
            }
            isLoading={isLoading}
            disabled={!target || (currentId !== target.id && isLoading)}
            data-testid="submit-delivery-option-button"
          >
            {strings.continuePayment}
          </Button>
        </div>
      )}
      <Divider className="mt-8" />
    </div>
  )
}

export default Shipping
