"use client"

import { useEffect, useState } from "react"
import { t } from "@lib/i18n"
import { liveFetch, rememberViewed, sessionId } from "@lib/live-client"

/** Live viewers + view count on the product page, powered by Node heartbeat. */
export default function LiveViewers({
  productId,
  title,
  handle,
  thumbnail,
  currentLocale,
}: {
  productId: string
  title: string
  handle: string
  thumbnail?: string | null
  currentLocale?: string | null
}) {
  const s = t(currentLocale)
  const [watching, setWatching] = useState(0)
  const [views, setViews] = useState(0)

  useEffect(() => {
    rememberViewed(productId)
    let stop = false
    const beat = async () => {
      try {
        const r = await liveFetch("/store/live/heartbeat", {
          method: "POST",
          body: JSON.stringify({
            session_id: sessionId(),
            path: `/products/${handle}`,
            product_id: productId,
            product_title: title,
            product_handle: handle,
            product_thumbnail: thumbnail || null,
          }),
        })
        if (!stop) {
          setWatching(r.product_viewers || 0)
          setViews(r.product_views || 0)
        }
      } catch { /* silent */ }
    }
    beat()
    const id = setInterval(beat, 20_000)
    return () => { stop = true; clearInterval(id) }
  }, [productId, title, handle, thumbnail])

  if (!watching && !views) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
      {watching > 0 && (
        <span className="flex items-center gap-2 rounded-full border border-[#30303a] bg-[#1a1a20] px-3 py-1 font-semibold text-[#f2f2f2]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ccff00] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ccff00]" />
          </span>
          {watching} {s.watchingNow}
        </span>
      )}
      {views > 1 && (
        <span className="text-[#a7a7b3]">👁 {views} {s.viewsCount}</span>
      )}
    </div>
  )
}
