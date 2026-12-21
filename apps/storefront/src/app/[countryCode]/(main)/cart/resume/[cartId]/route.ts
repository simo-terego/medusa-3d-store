import { sdk } from "@lib/config"
import { HttpTypes } from "@medusajs/types"
import { activateCart } from "@lib/util/server-cart"
import { getRequestOrigin } from "@lib/util/site"
import { NextResponse } from "next/server"

const NO_STORE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }

/**
 * Resume a cart: UCP checkout `continue_url` and abandoned-cart recovery
 * WhatsApp links (`/ma/cart/resume/<id>?promo=LAMSA20`). A valid promo
 * code is applied best-effort (merged with existing codes) and stamped
 * in cart metadata so the order carries recovery attribution; a bad or
 * expired code never blocks resuming the cart.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ countryCode: string; cartId: string }> }
) {
  const { countryCode, cartId } = await params
  const promoRaw = new URL(request.url).searchParams.get("promo") || ""
  const promo = promoRaw.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32)

  let cart: HttpTypes.StoreCart
  try {
    const res = await sdk.store.cart.retrieve(cartId, {
      fields: "id,completed_at,metadata,*promotions",
    })
    cart = res.cart
    if (cart.completed_at || cart.metadata?.ucp_canceled === true) {
      throw new Error("Cart is no longer open")
    }
  } catch {
    return new NextResponse("This cart link has expired", {
      status: 410,
      headers: NO_STORE,
    })
  }

  if (promo) {
    try {
      const existing = (cart.promotions || [])
        .map((p) => p.code)
        .filter((c): c is string => Boolean(c))
      await sdk.store.cart.update(cartId, {
        promo_codes: [...new Set([...existing, promo])],
        metadata: {
          ...(cart.metadata || {}),
          recovery_code: promo,
          recovery_resumed_at: new Date().toISOString(),
        },
      })
    } catch {
      // Promo missing/expired: still resume, stamp attribution only.
      try {
        await sdk.store.cart.update(cartId, {
          metadata: {
            ...(cart.metadata || {}),
            recovery_code: promo,
            recovery_resumed_at: new Date().toISOString(),
          },
        })
      } catch { /* resume must not fail on metadata */ }
    }
  }

  await activateCart(cartId)

  return NextResponse.redirect(
    `${getRequestOrigin(request)}/${countryCode}/checkout`,
    { status: 303, headers: NO_STORE }
  )
}
