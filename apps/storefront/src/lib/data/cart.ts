"use server"

import { sdk } from "@lib/config"
import medusaError from "@lib/util/medusa-error"
import { HttpTypes } from "@medusajs/types"
import { revalidateTag } from "next/cache"
import { redirect } from "next/navigation"
import {
  getAuthHeaders,
  getCacheOptions,
  getCacheTag,
  getCartId,
  removeCartId,
  setCartId,
} from "./cookies"
import { getRegion } from "./regions"
import { getLocale } from "./locale-actions"
import { COD_ZONES, isStockDyaliOnlyCart, zoneForCity } from "@lib/cod"

/**
 * Retrieves a cart by its ID. If no ID is provided, it will use the cart ID from the cookies.
 * @param cartId - optional - The ID of the cart to retrieve.
 * @returns The cart object if found, or null if not found.
 */
export async function retrieveCart(cartId?: string, fields?: string) {
  const id = cartId || (await getCartId())
  fields ??=
    "*items, *region, *items.product, +items.product.handle, +items.product.metadata, *items.variant, +items.variant.sku, *items.thumbnail, *items.metadata, +items.total, *promotions, +shipping_methods.name"

  if (!id) {
    return null
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("carts")),
  }

  return await sdk.client
    .fetch<HttpTypes.StoreCartResponse>(`/store/carts/${id}`, {
      method: "GET",
      query: {
        fields,
      },
      headers,
      next,
      cache: "force-cache",
    })
    .then(({ cart }: { cart: HttpTypes.StoreCart }) => cart)
    .catch(() => null)
}

export async function getOrSetCart(countryCode: string) {
  const region = await getRegion(countryCode)

  if (!region) {
    throw new Error(`Region not found for country code: ${countryCode}`)
  }

  let cart = await retrieveCart(undefined, "id,region_id")

  const headers = {
    ...(await getAuthHeaders()),
  }

  if (!cart) {
    const locale = await getLocale()
    const cartResp = await sdk.store.cart.create(
      { region_id: region.id, locale: locale || undefined },
      {},
      headers
    )
    cart = cartResp.cart

    await setCartId(cart.id)

    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  if (cart && cart?.region_id !== region.id) {
    await sdk.store.cart.update(cart.id, { region_id: region.id }, {}, headers)
    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  return cart
}

export async function updateCart(data: HttpTypes.StoreUpdateCart) {
  const cartId = await getCartId()

  if (!cartId) {
    throw new Error("No existing cart found, please create one before updating")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.cart
    .update(cartId, data, {}, headers)
    .then(async ({ cart }: { cart: HttpTypes.StoreCart }) => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })

      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })

      return cart
    })
    .catch(medusaError)
}

export async function addToCart({
  variantId,
  quantity,
  countryCode,
}: {
  variantId: string
  quantity: number
  countryCode: string
}) {
  if (!variantId) {
    throw new Error("Missing variant ID when adding to cart")
  }

  const cart = await getOrSetCart(countryCode)

  if (!cart) {
    throw new Error("Error retrieving or creating cart")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.cart
    .createLineItem(
      cart.id,
      {
        variant_id: variantId,
        quantity,
      },
      {},
      headers
    )
    .then(async () => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })

      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })
    })
    .catch(medusaError)
}

export async function updateLineItem({
  lineId,
  quantity,
}: {
  lineId: string
  quantity: number
}) {
  if (!lineId) {
    throw new Error("Missing lineItem ID when updating line item")
  }

  const cartId = await getCartId()

  if (!cartId) {
    throw new Error("Missing cart ID when updating line item")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.cart
    .updateLineItem(cartId, lineId, { quantity }, {}, headers)
    .then(async () => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })

      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })
    })
    .catch(medusaError)
}

export async function deleteLineItem(lineId: string) {
  if (!lineId) {
    throw new Error("Missing lineItem ID when deleting line item")
  }

  const cartId = await getCartId()

  if (!cartId) {
    throw new Error("Missing cart ID when deleting line item")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.cart
    .deleteLineItem(cartId, lineId, {}, headers)
    .then(async () => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })

      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })
    })
    .catch(medusaError)
}

export async function setShippingMethod({
  cartId,
  shippingMethodId,
}: {
  cartId: string
  shippingMethodId: string
}) {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.cart
    .addShippingMethod(cartId, { option_id: shippingMethodId }, {}, headers)
    .then(async () => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })
    })
    .catch(medusaError)
}

export async function initiatePaymentSession(
  cart: HttpTypes.StoreCart,
  data: HttpTypes.StoreInitializePaymentSession
) {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.payment
    .initiatePaymentSession(cart, data, {}, headers)
    .then(async (resp) => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })
      return resp
    })
    .catch(medusaError)
}

export async function applyPromotions(codes: string[]) {
  const cartId = await getCartId()

  if (!cartId) {
    throw new Error("No existing cart found")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.cart
    .update(cartId, { promo_codes: codes }, {}, headers)
    .then(async () => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })

      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })
    })
    .catch(medusaError)
}

export async function applyGiftCard(code: string) {
  //   const cartId = getCartId()
  //   if (!cartId) return "No cartId cookie found"
  //   try {
  //     await updateCart(cartId, { gift_cards: [{ code }] }).then(() => {
  //       revalidateTag("cart")
  //     })
  //   } catch (error: any) {
  //     throw error
  //   }
}

export async function removeDiscount(code: string) {
  // const cartId = getCartId()
  // if (!cartId) return "No cartId cookie found"
  // try {
  //   await deleteDiscount(cartId, code)
  //   revalidateTag("cart")
  // } catch (error: any) {
  //   throw error
  // }
}

export async function removeGiftCard(
  codeToRemove: string,
  giftCards: any[]
  // giftCards: GiftCard[]
) {
  //   const cartId = getCartId()
  //   if (!cartId) return "No cartId cookie found"
  //   try {
  //     await updateCart(cartId, {
  //       gift_cards: [...giftCards]
  //         .filter((gc) => gc.code !== codeToRemove)
  //         .map((gc) => ({ code: gc.code })),
  //     }).then(() => {
  //       revalidateTag("cart")
  //     })
  //   } catch (error: any) {
  //     throw error
  //   }
}

export async function submitPromotionForm(
  currentState: unknown,
  formData: FormData
) {
  const code = formData.get("code") as string
  try {
    await applyPromotions([code])
  } catch (e: any) {
    return e.message
  }
}

// TODO: Pass a POJO instead of a form entity here
export async function setAddresses(currentState: unknown, formData: FormData) {
  try {
    if (!formData) {
      throw new Error("No form data found when setting addresses")
    }
    const cartId = getCartId()
    if (!cartId) {
      throw new Error("No existing cart found when setting addresses")
    }

    // Short Morocco COD form: name, phone, city, address. Defaults fill the
    // fields Medusa expects; email is optional (guest checkout).
    const fullName = String(formData.get("shipping_address.first_name") || "").trim()
    const phoneRaw = String(formData.get("shipping_address.phone") || "")
    const phone = phoneRaw.replace(/[\s-]/g, "").replace(/^(\+212|00212)/, "0")
    if (!/^0[67]\d{8}$/.test(phone)) {
      return "دخل رقم هاتف مغربي صحيح: 06 أو 07 + 8 أرقام"
    }
    const note = String(formData.get("note") || "").trim()
    const data = {
      shipping_address: {
        first_name: fullName.split(" ")[0] || fullName,
        last_name: fullName.split(" ").slice(1).join(" ") || "-",
        address_1: formData.get("shipping_address.address_1"),
        address_2: note,
        company: "",
        postal_code: "20000",
        city: formData.get("shipping_address.city"),
        country_code: "ma",
        province: "",
        phone,
      },
      email:
        formData.get("email") || `guest-${phone}@lamsa.ma`,
    } as any

    const sameAsBilling = formData.get("same_as_billing")
    if (sameAsBilling === "on") data.billing_address = data.shipping_address

    if (sameAsBilling !== "on")
      data.billing_address = {
        first_name: formData.get("billing_address.first_name"),
        last_name: formData.get("billing_address.last_name"),
        address_1: formData.get("billing_address.address_1"),
        address_2: "",
        company: formData.get("billing_address.company"),
        postal_code: formData.get("billing_address.postal_code"),
        city: formData.get("billing_address.city"),
        country_code: formData.get("billing_address.country_code"),
        province: formData.get("billing_address.province"),
        phone: formData.get("billing_address.phone"),
      }
    await updateCart(data)
  } catch (e: any) {
    return e.message
  }

  redirect(
    `/ma/checkout?step=delivery`
  )
}

const COD_ERRORS = {
  ar: {
    fill: "عمّر الاسم والهاتف والمدينة والعنوان",
    phone: "دخل رقم هاتف مغربي صحيح: 06 أو 07 + 8 أرقام",
    generic: "وقع مشكل، عاود المحاولة ولا طلبنا في واتساب",
  },
  fr: {
    fill: "Remplissez nom, téléphone, ville et adresse",
    phone: "Entrez un numéro marocain valide : 06 ou 07 + 8 chiffres",
    generic: "Un problème est survenu, réessayez ou commandez sur WhatsApp",
  },
  en: {
    fill: "Fill in name, phone, city and address",
    phone: "Enter a valid Moroccan number: 06 or 07 + 8 digits",
    generic: "Something went wrong, try again or order on WhatsApp",
  },
} as const

/**
 * One-step COD checkout: form -> thank-you page. Sets addresses, auto
 * shipping zone by city, COD (manual) payment session, completes order.
 */
export async function placeCodOrder(currentState: unknown, formData: FormData) {
  const localeRaw = String(formData.get("locale") || "ar")
  const errors =
    COD_ERRORS[localeRaw as keyof typeof COD_ERRORS] ?? COD_ERRORS.ar
  try {
    const cartId = await getCartId()
    if (!cartId) return errors.generic

    const fullName = String(
      formData.get("shipping_address.first_name") || ""
    ).trim()
    const phone = String(formData.get("shipping_address.phone") || "")
      .replace(/[\s-]/g, "")
      .replace(/^(\+212|00212)/, "0")
    const city = String(formData.get("shipping_address.city") || "").trim()
    const address = String(
      formData.get("shipping_address.address_1") || ""
    ).trim()
    if (!fullName || !city || !address) return errors.fill
    if (!/^0[67]\d{8}$/.test(phone)) return errors.phone

    const shippingAddress = {
      first_name: fullName.split(" ")[0] || fullName,
      last_name: fullName.split(" ").slice(1).join(" ") || "-",
      address_1: address,
      address_2: String(formData.get("note") || "").trim(),
      company: "",
      postal_code: "20000",
      city,
      country_code: "ma",
      province: "",
      phone,
    }
    await updateCart({
      shipping_address: shippingAddress,
      billing_address: shippingAddress,
      email: String(formData.get("email") || "") || `guest-${phone}@lamsa.ma`,
    } as any)

    // Auto shipping: zone option matching the city (unknown -> big cities).
    const headers = { ...(await getAuthHeaders()) }
    const zone = zoneForCity(city)
    const { shipping_options } = await sdk.client.fetch<{
      shipping_options: HttpTypes.StoreCartShippingOption[]
    }>("/store/shipping-options", {
      method: "GET",
      query: { cart_id: cartId },
      headers,
    })
    const methods = (shipping_options ?? []).filter(
      (sm) =>
        (sm as unknown as { service_zone?: { fulfillment_set?: { type?: string } } })
          .service_zone?.fulfillment_set?.type !== "pickup"
    )
    const optionZone = (option: HttpTypes.StoreCartShippingOption) => {
      const raw = `${option.name ?? ""} ${(option as { type?: { code?: string; label?: string } }).type?.code ?? ""}`.toLowerCase()
      return (
        COD_ZONES.find((z) => raw.includes(z.code)) ||
        COD_ZONES.find((z) => z.feeMad === option.amount)
      )
    }
    const currentCart = await retrieveCart()
    const stockDyaliOnly = isStockDyaliOnlyCart(currentCart?.items)
    const target = stockDyaliOnly
      ? methods.find((m) =>
          `${m.name ?? ""} ${(m as { type?: { code?: string } }).type?.code ?? ""}`
            .toLowerCase()
            .includes("stockdyali")
        ) ?? methods.find((m) => m.amount === 0)
      : methods.find((m) => optionZone(m)?.code === zone.code) ??
      methods.find((m) => m.amount === zone.feeMad) ??
      methods[0]
    if (!target) return errors.generic
    await setShippingMethod({ cartId, shippingMethodId: target.id })

    // COD payment session (manual provider), no payment step shown.
    const cart = await retrieveCart()
    if (!cart) return errors.generic
    const { payment_providers } = await sdk.client.fetch<{
      payment_providers: { id: string }[]
    }>("/store/payment-providers", {
      method: "GET",
      query: { region_id: cart.region?.id ?? "" },
      headers,
    })
    const provider =
      payment_providers?.find((p) => p.id.startsWith("pp_system_default")) ??
      payment_providers?.find((p) => !p.id.startsWith("pp_stripe_")) ??
      payment_providers?.[0]
    if (!provider) return errors.generic
    const active = cart.payment_collection?.payment_sessions?.find(
      (s) => s.status === "pending" && s.provider_id === provider.id
    )
    if (!active) {
      await initiatePaymentSession(cart, { provider_id: provider.id })
    }
  } catch (e: any) {
    if (e?.digest?.startsWith?.("NEXT_REDIRECT")) throw e
    return errors.generic
  }
  // Redirects to the thank-you page on success.
  await placeOrder().catch((e: any) => {
    if (e?.digest?.startsWith?.("NEXT_REDIRECT")) throw e
  })
  return errors.generic
}

/**
 * Places an order for a cart. If no cart ID is provided, it will use the cart ID from the cookies.
 * @param cartId - optional - The ID of the cart to place an order for.
 * @returns The cart object if the order was successful, or null if not.
 */
export async function placeOrder(cartId?: string) {
  const id = cartId || (await getCartId())

  if (!id) {
    throw new Error("No existing cart found when placing an order")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const cartRes = await sdk.store.cart
    .complete(id, {}, headers)
    .then(async (cartRes) => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })
      return cartRes
    })
    .catch(medusaError)

  if (cartRes?.type === "order") {
    const countryCode =
      cartRes.order.shipping_address?.country_code?.toLowerCase()

    const orderCacheTag = await getCacheTag("orders")
    revalidateTag(orderCacheTag, { expire: 0 })

    removeCartId()
    redirect(`/${countryCode}/order/${cartRes?.order.id}/confirmed`)
  }

  return cartRes.cart
}

/**
 * Updates the countrycode param and revalidates the regions cache
 * @param regionId
 * @param countryCode
 */
export async function updateRegion(countryCode: string, currentPath: string) {
  const cartId = await getCartId()
  const region = await getRegion(countryCode)

  if (!region) {
    throw new Error(`Region not found for country code: ${countryCode}`)
  }

  if (cartId) {
    await updateCart({ region_id: region.id })
    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  const regionCacheTag = await getCacheTag("regions")
  revalidateTag(regionCacheTag, { expire: 0 })

  const productsCacheTag = await getCacheTag("products")
  revalidateTag(productsCacheTag, { expire: 0 })

  redirect(`/${countryCode}${currentPath}`)
}

export async function listCartOptions() {
  const cartId = await getCartId()
  const headers = {
    ...(await getAuthHeaders()),
  }
  const next = {
    ...(await getCacheOptions("shippingOptions")),
  }

  return await sdk.client.fetch<{
    shipping_options: HttpTypes.StoreCartShippingOption[]
  }>("/store/shipping-options", {
    query: { cart_id: cartId },
    next,
    headers,
    cache: "force-cache",
  })
}

/**
 * Landing-page order: fresh cart with only this product, then COD flow.
 * Ad attribution (UTM + LP handle) is stored in cart metadata; Medusa's
 * complete-cart workflow copies cart metadata onto the order, so the COD
 * admin queue can show which campaign produced the order.
 */
export async function placeLpOrder(currentState: unknown, formData: FormData) {
  const variantId = String(formData.get("variant_id") || "")
  const quantity = Math.max(1, Number(formData.get("quantity") || 1))
  const countryCode = String(formData.get("country_code") || "ma")
  if (!variantId) return "generic"
  const metadata: Record<string, string> = { source: formData.get("order_source") === "product" ? "product" : "lp" }
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
    "lp_handle",
  ]) {
    const clean = String(formData.get(key) || "")
      .replace(/[<>"'`]/g, "")
      .trim()
      .slice(0, 120)
    if (clean) metadata[key] = clean
  }
  try {
    const region = await getRegion(countryCode)
    if (!region) return "generic"
    const headers = { ...(await getAuthHeaders()) }
    const locale = await getLocale()
    const { cart } = await sdk.store.cart.create(
      { region_id: region.id, locale: locale || undefined, metadata },
      {},
      headers
    )
    await setCartId(cart.id)
    await sdk.store.cart.createLineItem(
      cart.id,
      { variant_id: variantId, quantity },
      {},
      headers
    )
  } catch (e: any) {
    if (e?.digest?.startsWith?.("NEXT_REDIRECT")) throw e
    return "generic"
  }
  return placeCodOrder(currentState, formData)
}
