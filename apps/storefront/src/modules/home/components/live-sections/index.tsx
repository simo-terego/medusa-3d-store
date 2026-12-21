"use client"

import { useEffect, useState } from "react"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { t } from "@lib/i18n"
import { liveFetch, viewedIds, type LiveProduct } from "@lib/live-client"

function Card({ p, badge, currency = "د.م." }: { p: LiveProduct & { count?: number }; badge?: string; currency?: string }) {
  return (
    <LocalizedClientLink
      href={`/products/${p.handle}`}
      className="cj-card group flex h-full flex-col rounded-2xl border border-[#30303a] bg-[#1a1a20] p-2"
    >
      <div className="relative overflow-hidden rounded-xl bg-[#22222a]">
        {p.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.thumbnail} alt={p.title} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="aspect-[4/5] w-full" />
        )}
        {badge && (
          <span className="absolute top-2 start-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-[#ccff00]">{badge}</span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-[#f2f2f2]">{p.title}</p>
      {p.price_mad != null && (
        <p className="mt-1 font-black text-[#ccff00]">{p.price_mad.toLocaleString("fr-MA")} {currency}</p>
      )}
    </LocalizedClientLink>
  )
}

/**
 * Homepage Node-power sections:
 * - Trending now: real product views tracked by the backend heartbeat
 * - Picked for you: recommendations API from recently viewed products
 * Hidden until there is real data (trending) so nothing fake shows.
 */
export default function LiveSections({ currentLocale }: { currentLocale?: string | null }) {
  const s = t(currentLocale)
  const [trending, setTrending] = useState<(LiveProduct & { count: number })[]>([])
  const [recs, setRecs] = useState<LiveProduct[]>([])

  useEffect(() => {
    let stop = false
    ;(async () => {
      try {
        const stats = await liveFetch("/store/live/stats")
        const top = (stats.top_viewed || []).filter((v: any) => v.handle && v.count > 0).slice(0, 8)
        if (top.length >= 2 && !stop) {
          // Enrich with prices from recommendations index via instant search of handles is
          // overkill; trending cards show title/thumb/views from live stats.
          setTrending(top.map((v: any) => ({
            id: v.id, title: v.title, handle: v.handle, thumbnail: v.thumbnail || null,
            price_mad: null, free_shipping: true, count: v.count,
          })))
        }
      } catch { /* silent */ }
      try {
        const viewed = viewedIds()
        const r = await liveFetch(`/store/recommendations?viewed=${encodeURIComponent(viewed.join(","))}&limit=8`)
        if (!stop && r.results?.length) setRecs(r.results)
      } catch { /* silent */ }
    })()
    return () => { stop = true }
  }, [])

  if (!trending.length && !recs.length) return null
  return (
    <>
      {trending.length > 0 && (
        <div className="content-container py-8">
          <h2 className="mb-4 text-2xl font-black text-[#f2f2f2]">{s.trendingNow}</h2>
          <div className="grid grid-cols-2 gap-3 medium:grid-cols-4">
            {trending.map((p) => (
              <Card currency={s.currencyMad} key={p.id} p={p} badge={`👁 ${p.count}`} />
            ))}
          </div>
        </div>
      )}
      {recs.length > 0 && (
        <div className="content-container py-8">
          <h2 className="mb-4 text-2xl font-black text-[#f2f2f2]">{s.forYou}</h2>
          <div className="grid grid-cols-2 gap-3 medium:grid-cols-4">
            {recs.map((p) => (
              <Card currency={s.currencyMad} key={p.id} p={p} badge={p.free_shipping ? s.freeShipping : undefined} />
            ))}
          </div>
        </div>
      )}
    </>
  )
}
