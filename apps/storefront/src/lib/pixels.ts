/**
 * Ad pixels: Meta (Facebook), Google (GA4/Ads gtag), TikTok.
 * Disabled until Simo sets the IDs in storefront .env.local:
 *   NEXT_PUBLIC_META_PIXEL_ID=1234567890
 *   NEXT_PUBLIC_GOOGLE_TAG_ID=G-XXXXXXX   (or AW-XXXXXXX for Google Ads)
 *   NEXT_PUBLIC_TIKTOK_PIXEL_ID=XXXXXXXXXXXX
 * No fake IDs. Scripts lazy-load on idle; Do-Not-Track respected.
 */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || ""
export const GOOGLE_TAG_ID = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID || ""
export const TIKTOK_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || ""

export const pixelsEnabled = () =>
  Boolean(META_PIXEL_ID || GOOGLE_TAG_ID || TIKTOK_PIXEL_ID)

type PixelEvent =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase"

const GOOGLE_EVENT: Record<PixelEvent, string> = {
  PageView: "page_view",
  ViewContent: "view_item",
  AddToCart: "add_to_cart",
  InitiateCheckout: "begin_checkout",
  Purchase: "purchase",
}

export function trackPixel(
  event: PixelEvent,
  data: {
    value?: number
    currency?: string
    content_ids?: string[]
    content_name?: string
    order_id?: string
  } = {}
) {
  if (typeof window === "undefined" || !pixelsEnabled()) return
  const w = window as any
  const payload = {
    value: data.value,
    currency: data.currency || "MAD",
    content_ids: data.content_ids,
    content_name: data.content_name,
    content_type: "product",
  }
  try {
    if (META_PIXEL_ID && w.fbq) w.fbq("track", event, payload)
  } catch {}
  try {
    if (TIKTOK_PIXEL_ID && w.ttq) {
      if (event === "PageView") w.ttq.page()
      else
        w.ttq.track(event === "Purchase" ? "CompletePayment" : event, payload)
    }
  } catch {}
  try {
    if (GOOGLE_TAG_ID && w.gtag) {
      w.gtag("event", GOOGLE_EVENT[event], {
        value: data.value,
        currency: data.currency || "MAD",
        transaction_id: data.order_id,
        items: (data.content_ids || []).map((id) => ({
          item_id: id,
          item_name: data.content_name,
        })),
      })
    }
  } catch {}
}
