import { retrieveCart } from "@lib/data/cart"
import TrackEvent from "@modules/pixels/track-event"
import CheckoutForm from "@modules/checkout/templates/checkout-form"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import { Metadata } from "next"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "كمّل الطلب | لمسة — LAMSA",
}

export default async function Checkout(props: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await props.params
  const cart = await retrieveCart()

  if (!cart || !cart.items?.length) {
    redirect(`/${countryCode}/cart`)
  }

  return (
    <div className="grid grid-cols-1 small:grid-cols-[1fr_416px] content-container gap-x-40 py-12 bg-[#121216] text-[#f2f2f2]">
      <TrackEvent event="InitiateCheckout" value={cart.total ?? undefined} contentIds={(cart.items||[]).map((i:any)=>i.product_id).filter(Boolean)} /><CheckoutForm cart={cart} customer={null} />
      <CheckoutSummary cart={cart} />
    </div>
  )
}
