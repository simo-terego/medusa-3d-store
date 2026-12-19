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
  compact = false,
}: {
  src: string
  alt: string
  currentLocale?: string | null
  /** Gallery mode: small corner pill over the product photo, viewer
      overlays the stage only after the click. */
  compact?: boolean
}) {
  const strings = t(currentLocale)
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [variant, setVariant] = useState("midnight")
  const hostRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<(HTMLElement & { variantName?: string }) | null>(
    null
  )
  // Demo sneaker GLB ships KHR_materials_variants colourways.
  const hasColourways = src.includes("sneaker")
  const colourways = [
    { code: "midnight", label: strings.colorMidnight, swatch: "#111827" },
    { code: "beach", label: strings.colorBeach, swatch: "#38BDF8" },
    { code: "street", label: strings.colorStreet, swatch: "#EF4444" },
  ]
  const chooseVariant = (code: string) => {
    setVariant(code)
    if (viewerRef.current) {
      viewerRef.current.variantName = code
    }
  }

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
      el.setAttribute("environment-image", "neutral")
      el.setAttribute("exposure", "1.25")
      el.setAttribute("tone-mapping", "aces")
      el.style.width = "100%"
      el.style.height = "480px"
      el.style.background =
        "radial-gradient(circle at 50% 40%, #22222a 0%, #121216 70%)"
      el.style.borderRadius = "16px"
      viewerRef.current = el as HTMLElement & { variantName?: string }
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
        className={
          compact
            ? "absolute bottom-3 left-3 z-20 rounded-full bg-[#ccff00] px-4 py-2 text-sm font-black text-black shadow-[0_0_20px_rgba(204,255,0,0.45)] transition-colors hover:bg-[#d9ff4d]"
            : "w-full py-4 rounded-2xl bg-[#ccff00] text-black font-bold text-lg hover:bg-[#d9ff4d] shadow-[0_0_30px_rgba(204,255,0,0.35)] transition-colors"
        }
        data-testid="open-3d-viewer"
      >
        {strings.view3d}
      </button>
    )
  }

  return (
    <div
      dir={isFrench(currentLocale) ? "ltr" : "rtl"}
      className={
        compact
          ? "absolute inset-0 z-20 overflow-y-auto bg-[#121216] p-3"
          : undefined
      }
    >
      {/* The host stays empty in React: model-viewer is appended imperatively,
          so React must never own children inside it (removeChild error). */}
      <div className="relative">
        <div ref={hostRef} data-testid="model-viewer-host" />
        {!ready && (
          <div className="h-[480px] flex flex-col gap-4 items-center justify-center rounded-2xl bg-[#1a1a20] text-[#f2f2f2]">
            <span className="cj-3d-spinner" aria-hidden="true" />
            {strings.loading3d}
          </div>
        )}
        {compact && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={strings.closeLabel}
            className="cj-btn absolute top-5 end-5 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[#ccff00] text-lg font-black text-black shadow-lg"
          >
            ✕
          </button>
        )}
      </div>
      {hasColourways && ready && (
        <div className="flex items-center justify-center gap-2 mt-3">
          {colourways.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => chooseVariant(c.code)}
              aria-pressed={variant === c.code}
              data-testid={`colourway-${c.code}`}
              className={
                "flex items-center gap-2 px-3 py-2 rounded-full border text-sm transition-colors " +
                (variant === c.code
                  ? "bg-[#1a1a20] text-[#f2f2f2] border-[#0b1e3a]"
                  : "bg-[#1a1a20] text-ui-fg-base border-ui-border-base hover:border-ui-fg-base")
              }
            >
              <span
                className="w-4 h-4 rounded-full border border-white shadow"
                style={{ backgroundColor: c.swatch }}
              />
              {c.label}
            </button>
          ))}
        </div>
      )}
      <p className="text-sm text-ui-fg-subtle mt-2 text-center">
        {strings.hint3d}
      </p>
    </div>
  )
}
