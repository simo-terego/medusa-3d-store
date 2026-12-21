import { Metadata } from "next"

import { listCartOptions, retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import { getBaseURL } from "@lib/util/env"
import { StoreCartShippingOption } from "@medusajs/types"
import CartMismatchBanner from "@modules/layout/components/cart-mismatch-banner"
import Footer from "@modules/layout/templates/footer"
import Nav from "@modules/layout/templates/nav"
import FreeShippingPriceNudge from "@modules/shipping/components/free-shipping-price-nudge"
import CodWhatsApp from "@modules/layout/components/cod-whatsapp"
import LiveActivity from "@modules/layout/components/live-activity"
import PowerBadge from "@modules/layout/components/power-badge"
import Fx from "@modules/layout/components/fx"
import { CompareBar } from "@modules/home/components/creative/client"
import { t } from "@lib/i18n"
import { getLocale } from "@lib/data/locale-actions"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function PageLayout(props: { children: React.ReactNode }) {
  const customer = await retrieveCustomer()
  const locale = await getLocale()
  const cart = await retrieveCart()
  let shippingOptions: StoreCartShippingOption[] = []

  if (cart) {
    const { shipping_options } = await listCartOptions()

    shippingOptions = shipping_options
  }

  return (
    <>
      <Nav />
      {customer && cart && (
        <CartMismatchBanner customer={customer} cart={cart} />
      )}

      {cart && (
        <FreeShippingPriceNudge
          variant="popup"
          cart={cart}
          shippingOptions={shippingOptions}
        />
      )}
      {props.children}
      <CompareBar currentLocale={locale} />
      <CodWhatsApp />
      <LiveActivity currentLocale={locale} />
      <PowerBadge locale={locale} />
      <Fx backTopLabel={t(locale).backTop} />
      <Footer />
    </>
  )
}
