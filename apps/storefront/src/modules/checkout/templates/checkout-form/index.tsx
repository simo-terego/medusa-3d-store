import { HttpTypes } from "@medusajs/types"
import CodCheckoutForm from "@modules/checkout/components/cod-checkout-form"

/** One-step COD checkout: short form + summary + one button. */
export default async function CheckoutForm({
  cart,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}) {
  if (!cart) {
    return null
  }

  return (
    <div className="w-full bg-[#1a1a20] text-[#f2f2f2] border border-[#30303a] rounded-lg p-6">
      <CodCheckoutForm cart={cart} />
    </div>
  )
}
