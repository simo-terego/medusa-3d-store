"use client"
import { useEffect, useState } from "react"
/** Real measured page load (Navigation Timing) + PWA service worker registration. */
export default function PowerBadge({ locale }: { locale?: string | null }) {
  const [ms, setMs] = useState<number | null>(null)
  const [install, setInstall] = useState<any>(null)
  useEffect(() => {
    const measure = () => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
      const v = nav ? (nav.loadEventEnd || nav.domContentLoadedEventEnd || nav.responseEnd) : 0
      if (v > 0) setMs(Math.round(v))
    }
    measure()
    window.addEventListener("load", measure)
    const iv = setInterval(measure, 1000)
    setTimeout(() => clearInterval(iv), 10000)
    if ("serviceWorker" in navigator) {
      // updateViaCache none: always check for a new SW so cache fixes land fast.
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => reg.update())
        .catch(() => {})
    }
    const onPrompt = (e: any) => { e.preventDefault(); setInstall(e) }
    window.addEventListener("beforeinstallprompt", onPrompt)
    return () => { window.removeEventListener("load", measure); window.removeEventListener("beforeinstallprompt", onPrompt) }
  }, [])
  const fr = locale?.startsWith("fr")
  if (ms == null && !install) return null
  return (
    <div className="fixed bottom-3 start-3 z-40 flex items-center gap-2 rounded-full border border-[#30303a] bg-black/75 px-3 py-1.5 text-[11px] font-bold text-[#d4d4d8] backdrop-blur">
      <span className="h-2 w-2 animate-pulse rounded-full bg-[#ccff00]" />
      {ms != null && <span>⚡ {fr ? "chargé en" : "تحمّلات في"} {(ms / 1000).toFixed(1)}s</span>}
      {install && <button className="text-[#ccff00] underline" onClick={() => { install.prompt(); setInstall(null) }}>{fr ? "Installer l'app" : "ثبّت التطبيق"}</button>}
    </div>
  )
}
