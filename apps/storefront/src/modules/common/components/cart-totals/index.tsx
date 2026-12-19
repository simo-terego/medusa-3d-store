"use client"

import { convertToLocale } from "@lib/util/money"
import React from "react"
import { useLocaleStrings } from "@lib/hooks/use-locale-strings"
import { FREE_SHIPPING_THRESHOLD_MAD, isStockDyaliOnlyCart } from "@lib/cod"

type CartTotalsProps = {
  totals: {
    total?: number | null
    subtotal?: number | null
    tax_total?: number | null
    currency_code: string
    item_subtotal?: number | null
    shipping_subtotal?: number | null
    discount_subtotal?: number | null
    items?: any[] | null
  }
}

const CartTotals: React.FC<CartTotalsProps> = ({ totals }) => {
  const {
    currency_code,
    total,
    tax_total,
    item_subtotal,
    shipping_subtotal,
    discount_subtotal,
    items,
  } = totals
  const stockDyaliOnly = isStockDyaliOnlyCart(items)
  const strings = useLocaleStrings()

  return (
    <div>
      <div className="flex flex-col gap-y-2 txt-medium text-ui-fg-subtle ">
        <div className="flex items-center justify-between">
          <span>{strings.subtotalExcl}</span>
          <span data-testid="cart-subtotal" data-value={item_subtotal || 0}>
            {convertToLocale({ amount: item_subtotal ?? 0, currency_code })}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>{strings.shipping}</span>
          <span data-testid="cart-shipping" data-value={shipping_subtotal || 0}>
            {stockDyaliOnly
              ? strings.shippingIncluded
              : (item_subtotal ?? 0) > FREE_SHIPPING_THRESHOLD_MAD &&
                  !(shipping_subtotal ?? 0)
                ? strings.freeShipping
              : convertToLocale({
                  amount: shipping_subtotal ?? 0,
                  currency_code,
                })}
          </span>
        </div>
        {!!discount_subtotal && (
          <div className="flex items-center justify-between">
            <span>{strings.discount}</span>
            <span
              className="text-ui-fg-interactive"
              data-testid="cart-discount"
              data-value={discount_subtotal || 0}
            >
              -{" "}
              {convertToLocale({
                amount: discount_subtotal ?? 0,
                currency_code,
              })}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="flex gap-x-1 items-center ">{strings.taxes}</span>
          <span data-testid="cart-taxes" data-value={tax_total || 0}>
            {convertToLocale({ amount: tax_total ?? 0, currency_code })}
          </span>
        </div>
      </div>
      <div className="h-px w-full border-b border-[#30303a] my-4" />
      <div className="flex items-center justify-between text-ui-fg-base mb-2 txt-medium ">
        <span>{strings.total}</span>
        <span
          className="txt-xlarge-plus"
          data-testid="cart-total"
          data-value={total || 0}
        >
          {convertToLocale({ amount: total ?? 0, currency_code })}
        </span>
      </div>
      <div className="h-px w-full border-b border-[#30303a] mt-4" />
    </div>
  )
}

export default CartTotals
