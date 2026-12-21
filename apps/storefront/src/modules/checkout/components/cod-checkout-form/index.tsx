"use client"

import { placeCodOrder } from "@lib/data/cart"
import {
  COD_CITIES,
  COD_ZONES,
  FREE_SHIPPING_THRESHOLD_MAD,
  isStockDyaliOnlyCart,
} from "@lib/cod"
import { useLocaleStrings, useStoreLocale } from "@lib/hooks/use-locale-strings"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import Input from "@modules/common/components/input"
import { Heading, Text } from "@modules/common/components/ui"
import { useActionState, useState } from "react"
import ErrorMessage from "../error-message"
import { SubmitButton } from "../submit-button"

/**
 * One-step Morocco COD checkout (Simo: form -> thank-you page, no
 * delivery/payment/review steps, one button). Shipping zone, COD payment
 * session and order completion happen server-side in placeCodOrder.
 */
const CodCheckoutForm = ({ cart }: { cart: HttpTypes.StoreCart }) => {
  const strings = useLocaleStrings()
  const locale = useStoreLocale()
  const [message, formAction] = useActionState(placeCodOrder, null)
  const [city, setCity] = useState(
    cart.shipping_address?.city || "الدار البيضاء"
  )

  const zone =
    COD_ZONES.find(
      (z) => z.code === COD_CITIES.find((c) => c.city === city)?.zone
    ) ?? COD_ZONES[1]
  const itemSubtotal = cart.item_subtotal ?? 0
  // Item discount only (discount_total would also count free-shipping promo)
  const itemDiscount =
    (cart as unknown as { discount_subtotal?: number }).discount_subtotal ?? 0
  const stockDyaliOnly = isStockDyaliOnlyCart(cart.items)
  const freeShipping =
    stockDyaliOnly || itemSubtotal > FREE_SHIPPING_THRESHOLD_MAD
  const shippingFee = freeShipping ? 0 : zone.feeMad
  const total =
    itemSubtotal -
    itemDiscount +
    shippingFee +
    (cart.tax_total ?? 0)
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: cart.currency_code })
  const fullName = [
    cart.shipping_address?.first_name,
    cart.shipping_address?.last_name,
  ]
    .filter((p) => p && p !== "-")
    .join(" ")
  const email =
    cart.email && !cart.email.startsWith("guest-") ? cart.email : ""

  return (
    <form action={formAction} className="flex flex-col gap-y-4">
      <Heading level="h2" className="text-3xl-regular">
        {strings.deliveryAddress}
      </Heading>
      <input type="hidden" name="locale" value={locale} />
      {email && <input type="hidden" name="email" value={email} />}
      <Input
        label={strings.fullName}
        name="shipping_address.first_name"
        autoComplete="name"
        defaultValue={fullName}
        required
        data-testid="shipping-first-name-input"
      />
      <Input
        label={strings.phoneWhatsapp}
        name="shipping_address.phone"
        autoComplete="tel"
        inputMode="tel"
        pattern="(\+212|00212|0)[\s-]?[67]([\s-]?[0-9]){8}" dir="ltr"
        title={strings.phoneTitle}
        defaultValue={cart.shipping_address?.phone || ""}
        required
        data-testid="shipping-phone-input"
      />
      <label className="flex flex-col gap-y-2 text-small-regular">
        {strings.city}
        <select
          name="shipping_address.city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          required
          data-testid="shipping-city-input"
          className="h-11 rounded-rounded border border-[#30303a] bg-[#22222a] text-[#f2f2f2] px-3"
        >
          {COD_CITIES.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city} — {strings.shipping}{" "}
              {freeShipping
                ? stockDyaliOnly
                  ? strings.shippingIncluded
                  : strings.freeShipping
                : `${COD_ZONES.find((z) => z.code === c.zone)?.feeMad} ${locale === "ar" ? "د.م." : locale === "en" ? "MAD" : "DH"}`}
            </option>
          ))}
        </select>
      </label>
      <Input
        label={strings.addressQuartier}
        name="shipping_address.address_1"
        autoComplete="address-line1"
        defaultValue={cart.shipping_address?.address_1 || ""}
        required
        data-testid="shipping-address-input"
      />
      <Input
        label={strings.noteOptional}
        name="note"
        defaultValue={cart.shipping_address?.address_2 || ""}
        data-testid="shipping-note-input"
      />

      <div className="bg-[#22222a] border border-[#30303a] rounded-rounded px-6 py-4 flex flex-col gap-y-2 txt-medium">
        <div className="flex items-center justify-between">
          <span>{strings.subtotalExcl}</span>
          <span>{money(itemSubtotal)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>
            {strings.shipping}:{" "}
            {stockDyaliOnly ? strings.shippingIncluded : zone[locale]}
          </span>
          <span>
            {stockDyaliOnly
              ? strings.shippingIncluded
              : freeShipping
                ? strings.freeShipping
                : money(shippingFee)}
          </span>
        </div>
        {!!itemDiscount && (
          <div className="flex items-center justify-between">
            <span>{strings.discount}</span>
            <span>- {money(itemDiscount)}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-[#f2f2f2] txt-large-plus">
          <span>{strings.total}</span>
          <span className="text-[#ccff00]">{money(total)}</span>
        </div>
        <Text className="txt-small text-ui-fg-subtle">
          {strings.codDeliveryNote}
        </Text>
      </div>

      <ErrorMessage error={message} data-testid="cod-checkout-error-message" />
      <SubmitButton
        className="w-full"
        size="large"
        data-testid="submit-order-button"
      >
        {strings.placeOrder}
      </SubmitButton>
      <Text className="txt-small text-ui-fg-subtle">{strings.reviewTerms}</Text>
    </form>
  )
}

export default CodCheckoutForm
