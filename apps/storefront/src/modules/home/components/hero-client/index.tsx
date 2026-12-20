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
  // Spotlight: garment under cursor/finger spins 2 turns, grows center
  // stage and shows its info card + buttons; auto-rotate pauses.
  const [spot, setSpot] = useState<number | null>(null)
  const [spinKey, setSpinKey] = useState(0)
  const [loaded, setLoaded] = useState<Set<number>>(
    () =>
      new Set(
        [-2, -1, 0, 1, 2].map((d) => (initial + d + n) % n)
      )
  )
  const drag = useRef<{ x: number; id: number } | null>(null)
  const slide = slides[active]

  const go = useCallback(
    (dir: number) => setActive((a) => (a + dir + n) % n),
    [n]
  )
  const jump = useCallback((i: number) => setActive(i), [])
  const spotlight = useCallback((i: number) => {
    setActive(i)
    setSpot((prev) => {
      if (prev !== i) setSpinKey((k) => k + 1)
      return i
    })
  }, [])
  const unspot = useCallback(() => setSpot(null), [])

  useEffect(() => {
    setLoaded((prev) => {
      const next = new Set(prev)
      ;[-2, -1, 0, 1, 2].forEach((d) => next.add((active + d + n) % n))
      return next.size === prev.size ? prev : next
    })
  }, [active, n])

  useEffect(() => {
    if (paused || spot !== null) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => go(1), 4200)
    return () => clearInterval(id)
  }, [paused, go, active, spot])

  const offsetOf = (i: number) => {
    let d = i - active
    if (d > n / 2) d -= n
    if (d < -n / 2) d += n
    return d
  }

  return (
    <div className="content-container relative py-8 small:py-12">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="rounded-full border border-[#ccff00]/50 bg-[#ccff00]/10 px-4 py-1 text-sm font-bold text-[#ccff00]">
          {badge}
        </span>
        {chips.map((chip) => (
          <span
            key={chip}
            className="rounded-full border border-[#30303a] bg-[#1a1a20]/80 px-4 py-1 text-sm font-bold text-[#d8d8e0]"
          >
            {chip}
          </span>
        ))}
      </div>

      <div
        className="cj-rail"
        dir="ltr"
        role="region"
        aria-roledescription="carousel"
        aria-label={featured}
        tabIndex={0}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => {
          setPaused(false)
          unspot()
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
        <div className="cj-rail-glow" aria-hidden="true" />
        <div className="cj-rail-watermark" aria-hidden="true">
          لمسة
        </div>
        {slides.map((s, i) => {
          const d = offsetOf(i)
          const ad = Math.abs(d)
          if (ad > 2) return null
          const isSpot = spot === i
          return (
            <button
              key={s.img}
              type="button"
              aria-label={s.name}
              aria-current={d === 0}
              onClick={() => spotlight(i)}
              onMouseEnter={() => spotlight(i)}
              onFocus={() => spotlight(i)}
              className={`cj-rail-item${isSpot ? " cj-rail-spot" : ""}`}
              style={{
                transform: `translateX(calc(-50% + ${d} * var(--rail-gap))) translateY(${isSpot ? -6 : ad * 14}px) scale(${isSpot ? 1.16 : 1 - ad * 0.21}) rotateY(${isSpot ? 0 : -d * 34}deg)`,
                opacity: spot !== null && !isSpot ? 0.32 : 1 - ad * 0.34,
                zIndex: isSpot ? 15 : 10 - ad,
                filter:
                  ad === 0
                    ? undefined
                    : `brightness(${1 - ad * 0.22}) saturate(${1 - ad * 0.25})`,
              }}
            >
              <span className="cj-rail-hook" aria-hidden="true" />
              {d === 0 && (
                <span className="cj-rail-new" dir="auto">
                  {newLabel}
                </span>
              )}
              <span
                key={isSpot ? `spin-${spinKey}` : "still"}
                className={`cj-rail-spinwrap${isSpot ? " cj-rail-spin" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={loaded.has(i) ? s.img : undefined}
                  alt={s.name}
                  width={s.w}
                  height={1200}
                  loading={d === 0 ? "eager" : "lazy"}
                  fetchPriority={d === 0 ? "high" : "low"}
                  draggable={false}
                  className="cj-rail-img"
                />
              </span>
              <span className="cj-rail-shadow" aria-hidden="true" />
            </button>
          )
        })}
        {spot !== null && (
          <div className="cj-rail-info" dir="auto" key={`info-${spot}`}>
            <div className="cj-rail-info-name">{slides[spot].name}</div>
            <div className="cj-rail-info-sub">{slides[spot].tagline}</div>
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

      <div className="mx-auto mt-2 flex max-w-2xl flex-col items-center gap-3 text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#8affd1]">
          ✦ {featured}
        </p>
        <h1
          key={slide.name}
          className="cj-hero-fade text-4xl font-black leading-[1.15] text-[#f2f2f2] small:text-5xl"
        >
          {slide.name}{" "}
          <span className="cj-grad-text">{slide.tagline}</span>
        </h1>
        <p
          key={slide.sub}
          className="cj-hero-fade max-w-xl text-lg leading-8 text-[#b8b8c0]"
        >
          {slide.sub}
        </p>
        <p
          key={slide.price}
          className="cj-hero-fade text-3xl font-black text-[#ccff00]"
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
        <div className="mt-2 grid w-full max-w-xl grid-cols-3 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-[#30303a] bg-[#1a1a20]/80 px-2 py-3"
            >
              <div className="text-2xl font-black text-[#ccff00]" dir="ltr">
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
