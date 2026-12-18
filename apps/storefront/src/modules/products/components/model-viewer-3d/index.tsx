"use client"

import { useEffect, useRef, useState } from "react"

import { isFrench, t } from "@lib/i18n"

/**
 * Lazy 3D viewer (Google <model-viewer>, Apache-2.0).
 * Performance rule: neither the library nor the GLB is downloaded until the
 * shopper clicks "شوف 3D". Product photos stay the default view.
 * The GLB URL comes from product metadata `model_3d_url` (set in admin/seed).
 */
export default function ModelViewer3D({
  src,
  alt,
  currentLocale,
}: {
  src: string
  alt: string
  currentLocale?: string | null
}) {
  const strings = t(currentLocale)
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || !hostRef.current) return
    let cancelled = false
    // Dynamic import: model-viewer (~300KB) loads only on demand.
    import("@google/model-viewer").then(() => {
      if (cancelled || !hostRef.current) return
      const el = document.createElement("model-viewer") as HTMLElement & {
        src: string
      }
      el.src = src
      el.setAttribute("alt", alt)
      el.setAttribute("camera-controls", "")
      el.setAttribute("auto-rotate", "")
      el.setAttribute("ar", "")
      el.setAttribute("ar-modes", "webxr scene-viewer quick-look")
      el.setAttribute("shadow-intensity", "1")
      el.style.width = "100%"
      el.style.height = "480px"
      el.style.background =
        "linear-gradient(180deg,#0b1e3a 0%,#123 60%,#f5f0e8 130%)"
      el.style.borderRadius = "16px"
      hostRef.current.replaceChildren(el)
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [open, src, alt])

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full py-4 rounded-2xl bg-[#0b1e3a] text-white font-bold text-lg hover:bg-[#12305e] transition-colors"
        data-testid="open-3d-viewer"
      >
        {strings.view3d}
      </button>
    )
  }

  return (
    <div dir={isFrench(currentLocale) ? "ltr" : "rtl"}>
      {/* The host stays empty in React: model-viewer is appended imperatively,
          so React must never own children inside it (removeChild error). */}
      <div className="relative">
        <div ref={hostRef} data-testid="model-viewer-host" />
        {!ready && (
          <div className="h-[480px] flex items-center justify-center rounded-2xl bg-[#0b1e3a] text-white">
            {strings.loading3d}
          </div>
        )}
      </div>
      <p className="text-sm text-ui-fg-subtle mt-2 text-center">
        {strings.hint3d}
      </p>
    </div>
  )
}
