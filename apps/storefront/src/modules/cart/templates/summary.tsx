"use client"

import { Button, Heading } from "@modules/common/components/ui"

import CartTotals from "@modules/common/components/cart-totals"
import Divider from "@modules/common/components/divider"
import DiscountCode from "@modules/checkout/components/discount-code"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"
import { FREE_SHIPPING_THRESHOLD_MAD, loyaltyPointsFor } from "@lib/cod"

type SummaryProps = {
  cart: HttpTypes.StoreCart
}

function getCheckoutStep(cart: HttpTypes.StoreCart) {
  if (!cart?.shipping_address?.address_1 || !cart.email) {
    return "address"
  } else if (cart?.shipping_methods?.length === 0) {
    return "delivery"
  } else {
    return "payment"
  }
}

const Summary = ({ cart }: SummaryProps) => {
  const step = getCheckoutStep(cart)

  return (
    <div className="flex flex-col gap-y-4">
      <Heading level="h2" className="text-[2rem] leading-[2.75rem]">
        Summary
      </Heading>
      <DiscountCode cart={cart} />
      <Divider />
      <CartTotals totals={cart} />
      <p className="text-small-regular text-ui-fg-subtle">
        الدفع عند الاستلام · توصيل مجاني للطلبات فوق {FREE_SHIPPING_THRESHOLD_MAD} درهم ·
        غادي تربح {loyaltyPointsFor(cart.item_total || 0)} نقطة ولاء ملي توصلك الطلبية
        (100 نقطة = 10 دراهم)
      </p>
      <LocalizedClientLink
        href={"/checkout?step=" + step}
        data-testid="checkout-button"
      >
        <Button className="w-full h-10">كمّل الطلب</Button>
      </LocalizedClientLink>
    </div>
  )
}

export default Summary
