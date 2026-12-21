"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export type HeroSlide = {
  name: string
  tagline: string
  sub: string
  price: string
  cta: string
  img: string
  href: string
  w: number
}

/**
 * LAMSA rail hero (Simo 2026-12-19, original design): women's cutout
 * products hanging on a rail — the center garment large and front,
 * neighbours smaller, turned and faded at the sides. Auto-rotates,
 * arrows / dots / drag / keyboard switch, name-price-desc-CTA below
 * follow the center product. Random start per refresh (server picks).
 * Only the visible window of images downloads, then neighbours preload.
 */
export default function HeroClient({
  slides,
  initial,
  badge,
  seeAll,
  featured,
  chips,
  stats,
  dragHint,
  prevLabel,
  nextLabel,
  newLabel,
  viewLabel,
  hoverHint,
}: {
  slides: HeroSlide[]
  initial: number
  badge: string
  seeAll: string
  featured: string
  chips: string[]
  stats: { value: number; suffix: string; label: string }[]
  dragHint: string
  prevLabel: string
  nextLabel: string
  newLabel: string
  viewLabel: string
  hoverHint: string
}) {
  const n = slides.length
  const [active, setActive] = useState(initial)
  const [paused, setPaused] = useState(false)
  // Spotlight: clicked garment grows more (no spin) and shows its
  // info card + buttons; auto-rotate pauses.
  const [spot, setSpot] = useState<number | null>(null)
  // Two-stage (Simo): hover grows a little only; click grows more + info
  const [hover, setHover] = useState<number | null>(null)
  const drag = useRef<{ x: number; id: number } | null>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const raf = useRef(0)
  // Background parallax: mouse only, CSS vars, no re-render (light)
  const parallax = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !railRef.current) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const el = railRef.current
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--px", px.toFixed(3))
      el.style.setProperty("--py", py.toFixed(3))
    })
  }, [])
  const parallaxReset = useCallback(() => {
    railRef.current?.style.setProperty("--px", "0")
    railRef.current?.style.setProperty("--py", "0")
  }, [])
  const slide = slides[active]

  const go = useCallback(
    (dir: number) => setActive((a) => (a + dir + n) % n),
    [n]
  )
  const jump = useCallback((i: number) => setActive(i), [])
  const spotlight = useCallback((i: number) => {
    setActive(i)
    setSpot(i)
  }, [])
  const unspot = useCallback(() => setSpot(null), [])
  useEffect(() => {
    if (spot === null) return
    const close = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest(".cj-rail, .cj-rail-info"))
        setSpot(null)
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setSpot(null)
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", esc)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", esc)
    }
  }, [spot])

  useEffect(() => {
    if (paused || spot !== null) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => go(1), 4200)
    return () => clearInterval(id)
  }, [paused, go, active, spot])

  const shown = spot ?? active

  return (
    <div className="content-container relative py-5 small:py-8">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="rounded-full border border-[#ccff00]/50 bg-[#ccff00]/10 px-3.5 py-1 text-[13px] font-bold text-[#ccff00]">
          {badge}
        </span>
        {chips.map((chip) => (
          <span
            key={chip}
            className="rounded-full border border-[#30303a] bg-[#1a1a20]/80 hidden px-3.5 py-1 text-[13px] font-bold text-[#d8d8e0] small:inline-block"
          >
            {chip}
          </span>
        ))}
      </div>

      <div onMouseLeave={() => setHover(null)}>
      <div
        ref={railRef}
        onPointerMove={parallax}
        className={`cj-rail${spot !== null ? " cj-rail-has-spot" : ""}`}
        dir="ltr"
        role="region"
        aria-roledescription="carousel"
        aria-label={featured}
        tabIndex={0}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => {
          setPaused(false)
          parallaxReset()
        }}
        onFocus={() => setPaused(true)}
        onBlur={() => {
          setPaused(false)
          unspot()
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1)
          if (e.key === "ArrowLeft") go(-1)
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, id: e.pointerId }
        }}
        onPointerUp={(e) => {
          if (!drag.current) return
          const dx = e.clientX - drag.current.x
          drag.current = null
          if (Math.abs(dx) > 42) go(dx < 0 ? 1 : -1)
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <div className="cj-rail-bar" aria-hidden="true" />
        <div className="cj-rail-glow" aria-hidden="true" style={{ left: spot !== null ? "50%" : `${(shown + 0.5) * (100 / n)}%` }} />
        <div className="cj-rail-floor" aria-hidden="true" />
        <div className="cj-rail-watermark" aria-hidden="true">
          لمسة
        </div>
        {slides.map((s, i) => {
          const isSpot = spot === i
          const isShown = shown === i
          return (
            <button
              key={s.img}
              type="button"
              aria-label={s.name}
              aria-current={isShown}
              onClick={() => (spot === i ? unspot() : spotlight(i))}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              className={`cj-rope-item${isSpot ? " cj-rail-spot" : hover === i ? " cj-rope-hover" : ""}${isShown ? " cj-rope-shown" : ""}`}
              style={{
                zIndex: isSpot ? 15 : isShown ? 12 : 5,
                opacity: spot !== null && !isSpot ? 0.1 : hover !== null && hover !== i && spot === null ? 0.62 : 1,
                transformOrigin:
                  i === 0 ? "18% 0" : i === n - 1 ? "82% 0" : "50% 0",
                ["--sway-delay" as string]: `${-(i * 0.83).toFixed(2)}s`,
                ["--sway-dur" as string]: `${(4.6 + (i % 4) * 0.55).toFixed(2)}s`,
              }}
            >
              <span className="cj-rail-hook" aria-hidden="true" />
              <span className="cj-rail-spinwrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.img}
                  alt={s.name}
                  width={s.w}
                  height={1200}
                  loading={i === initial ? "eager" : "lazy"}
                  fetchPriority={i === initial ? "high" : "low"}
                  draggable={false}
                  className="cj-rail-img"
                />
              </span>
              {isShown && spot === null && <span className="cj-rail-new">{newLabel}</span>}
              <span className="cj-rail-shadow" aria-hidden="true" />
            </button>
          )
        })}
        <button
          type="button"
          aria-label={prevLabel}
          onClick={() => go(-1)}
          className="cj-rail-arrow cj-rail-arrow-prev"
        >
          ‹
        </button>
        <button
          type="button"
          aria-label={nextLabel}
          onClick={() => go(1)}
          className="cj-rail-arrow cj-rail-arrow-next"
        >
          ›
        </button>
      </div>

        {spot !== null && (
          <div className="cj-rail-info" dir="auto" key={`info-${spot}`}>
            <div className="cj-rail-info-name">{slides[spot].name}</div>
            <div className="cj-rail-info-sub">{slides[spot].tagline}</div>
            <div className="cj-rail-info-desc">{slides[spot].sub}</div>
            <div className="cj-rail-info-price" dir="ltr">
              {slides[spot].price}
            </div>
            <div className="cj-rail-info-btns">
              <LocalizedClientLink
                href={slides[spot].href}
                className="cj-rail-info-order"
              >
                {slides[spot].cta}
              </LocalizedClientLink>
              <LocalizedClientLink
                href={slides[spot].href}
                className="cj-rail-info-view"
              >
                {viewLabel}
              </LocalizedClientLink>
            </div>
          </div>
        )}
      </div>

      <div className="mx-auto mt-1 flex max-w-2xl flex-col items-center gap-2 text-center">
        {spot === null && (
          <>
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#8affd1]">
          ✦ {featured}
        </p>
        <h1
          key={slide.name}
          className="cj-hero-fade text-[32px] font-black leading-[1.18] text-[#f2f2f2] small:text-[42px]"
        >
          {slide.name}{" "}
          <span className="cj-grad-text">{slide.tagline}</span>
        </h1>
        <p
          key={slide.sub}
          className="cj-hero-fade max-w-xl text-[15px] leading-7 text-[#b8b8c0] small:text-base"
        >
          {slide.sub}
        </p>
        <p
          key={slide.price}
          className="cj-hero-fade text-[26px] font-black leading-none text-[#ccff00]"
          dir="ltr"
        >
          {slide.price}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <LocalizedClientLink
            href={slide.href}
            className="cj-btn cj-rail-cta"
          >
            {slide.cta}
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/store"
            className="cj-btn rounded-full border border-[#3a3a44] bg-[#1a1a20] px-7 py-3 font-black text-[#f2f2f2]"
          >
            {seeAll}
          </LocalizedClientLink>
        </div>
          </>
        )}
        <div
          className="mt-1 flex items-center justify-center gap-2"
          role="tablist"
          aria-label={featured}
        >
          {slides.map((s, i) => (
            <button
              key={s.img}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={s.name}
              onClick={() => jump(i)}
              className={`h-2 rounded-full transition-all duration-500 ${
                i === active
                  ? "w-8 bg-[#ccff00]"
                  : "w-2 bg-[#3a3a44] hover:bg-[#55555f]"
              }`}
            />
          ))}
        </div>
        <p className="text-xs text-[#8a8a94]">✦ {hoverHint} · {dragHint}</p>
        <div className="mt-1 grid w-full max-w-lg grid-cols-3 gap-2.5">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-[#30303a] bg-[#1a1a20]/70 px-2 py-2"
            >
              <div className="text-xl font-black text-[#ccff00]" dir="ltr">
                {s.value}
                {s.suffix}
              </div>
              <div className="mt-1 text-[11px] leading-4 text-[#b8b8c0]">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
