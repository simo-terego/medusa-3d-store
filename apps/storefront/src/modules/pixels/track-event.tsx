"use client"

import { trackPixel } from "@lib/pixels"
import { useEffect, useRef } from "react"

/** Fires a pixel event once on mount (ViewContent / InitiateCheckout / Purchase). */
export default function TrackEvent({
  event,
  value,
  contentIds,
  contentName,
  orderId,
}: {
  event: "ViewContent" | "InitiateCheckout" | "Purchase"
  value?: number
  contentIds?: string[]
  contentName?: string
  orderId?: string
}) {
  const fired = useRef(false)
  useEffect(() => {
    if (fired.current) return
    fired.current = true
    const t = setTimeout(
      () =>
        trackPixel(event, {
          value,
          content_ids: contentIds,
          content_name: contentName,
          order_id: orderId,
        }),
      800
    )
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
