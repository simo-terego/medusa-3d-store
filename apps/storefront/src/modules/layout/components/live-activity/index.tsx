"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { t } from "@lib/i18n"
import { feedUrl, liveFetch, liveHeaders, sessionId } from "@lib/live-client"

type LiveEvent = { type: string; city?: string; product_title?: string; at: number }

/**
 * Node realtime in the browser:
 * - heartbeat presence (viewers now pill)
 * - SSE live order feed toast (real orders, anonymized city + product)
 */
export default function LiveActivity({ currentLocale }: { currentLocale?: string | null }) {
  const s = t(currentLocale)
  const pathname = usePathname()
  const [viewers, setViewers] = useState(0)
  const [toast, setToast] = useState<LiveEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const queue = useRef<LiveEvent[]>([])
  const showing = useRef(false)

  const showNext = () => {
    if (showing.current || dismissed) return
    const next = queue.current.shift()
    if (!next) return
    showing.current = true
    setToast(next)
    setTimeout(() => {
      setToast(null)
      showing.current = false
      setTimeout(showNext, 6000)
    }, 6000)
  }

  // Presence heartbeat
  useEffect(() => {
    let stop = false
    const beat = async () => {
      try {
        const r = await liveFetch("/store/live/heartbeat", {
          method: "POST",
          body: JSON.stringify({ session_id: sessionId(), path: pathname }),
        })
        if (!stop) setViewers(r.viewers || 0)
      } catch { /* backend down: stay silent */ }
    }
    beat()
    const id = setInterval(beat, 20_000)
    return () => { stop = true; clearInterval(id) }
  }, [pathname])

  // SSE feed via fetch streaming (EventSource cannot send the publishable key)
  useEffect(() => {
    const ctrl = new AbortController()
    let seedShown = false
    ;(async () => {
      try {
        const res = await fetch(feedUrl().split("?")[0], {
          headers: liveHeaders(),
          signal: ctrl.signal,
        })
        if (!res.ok || !res.body) return
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ""
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const parts = buffer.split("\n\n")
          buffer = parts.pop() || ""
          for (const part of parts) {
            const eventLine = part.split("\n").find((l) => l.startsWith("event:"))
            const dataLine = part.split("\n").find((l) => l.startsWith("data:"))
            if (!dataLine) continue
            const data = JSON.parse(dataLine.slice(5))
            const kind = eventLine?.slice(6).trim()
            if (kind === "seed") {
              setViewers(data.viewers_now || 0)
              const orders = (data.events || []).filter((e: LiveEvent) => e.type === "order" && e.product_title)
              if (orders.length && !seedShown) {
                seedShown = true
                // Show one real recent order shortly after landing.
                setTimeout(() => { queue.current.push(orders[0]); showNext() }, 4000)
              }
            } else if (kind === "live" && data.type === "order" && data.product_title) {
              queue.current.push(data)
              showNext()
            } else if (kind === "ping") {
              setViewers(data.viewers_now || 0)
            }
          }
        }
      } catch { /* stream closed */ }
    })()
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ago = (at: number) => {
    const mins = Math.max(0, Math.round((Date.now() - at) / 60000))
    if (mins < 2) return s.justNow
    if (mins < 60) return `${mins} ${s.minutesAgo}`
    const hours = Math.round(mins / 60)
    if (hours < 24) return `${hours} ${s.hoursAgo}`
    return `${Math.round(hours / 24)} ${s.daysAgo}`
  }

  return (
    <>
      {viewers > 1 && (
        <div className="fixed bottom-24 start-4 z-40 flex items-center gap-2 rounded-full border border-[#30303a] bg-[#121216]/90 px-3 py-1.5 text-xs font-semibold text-[#f2f2f2] backdrop-blur">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ccff00] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ccff00]" />
          </span>
          {viewers} {s.viewersNow}
        </div>
      )}
      {toast && !dismissed && (
        <div className="fixed bottom-36 start-4 z-40 max-w-xs rounded-2xl border border-[#30303a] bg-[#1a1a20]/95 p-3 shadow-2xl backdrop-blur transition-all">
          <button
            onClick={() => { setDismissed(true); setToast(null) }}
            aria-label={s.closeLabel}
            className="absolute end-2 top-1 text-[#a7a7b3] hover:text-white"
          >
            ×
          </button>
          <p className="text-xs font-bold text-[#ccff00]">🟢 {s.liveNow}</p>
          <p className="mt-1 text-sm text-[#f2f2f2]">
            {s.orderedFrom} {toast.city || s.storeName}: <span className="font-semibold">{toast.product_title}</span>
          </p>
          <p className="mt-0.5 text-xs text-[#a7a7b3]">{ago(toast.at)}</p>
        </div>
      )}
    </>
  )
}
