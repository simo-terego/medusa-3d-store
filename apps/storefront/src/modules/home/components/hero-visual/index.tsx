"use client"

import { useEffect, useRef, useState } from "react"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * LAMSA hero stage (Simo 2026-12-19): a real store product photo with
 * its background erased (cutout WebP, 61 KB) floating in 3D — tilt and
 * parallax layers, volt glow, rotating ring, floor shadow, trust chips
 * and a price tag linking to the product. Pure CSS transforms, no 3D
 * library download; the GLB viewer stays lazy on product pages.
 */
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(to)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const p = Math.min((now - start) / 1200, 1)
          setValue(Math.round(to * (1 - Math.pow(1 - p, 3))))
          if (p < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      },
      { threshold: 0.4 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [to])
  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  )
}

export default function HeroVisual({
  featured,
  products,
  chips,
  stats,
  dragHint,
}: {
  featured: string
  products: { name: string; price: string; img: string; href: string; w: number }[]
  chips: string[]
  stats: { value: number; suffix: string; label: string }[]
  dragHint: string
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const raf = useRef(0)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused || products.length < 2) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => setActive((a) => (a + 1) % products.length), 4500)
    return () => clearInterval(id)
  }, [paused, products.length])
  const product = products[active]

  const onMove = (e: React.PointerEvent) => {
    const el = stageRef.current
    if (!el || raf.current) return
    const { clientX, clientY } = e
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const r = el.getBoundingClientRect()
      const px = (clientX - r.left) / r.width - 0.5
      const py = (clientY - r.top) / r.height - 0.5
      el.style.setProperty("--hry", `${(px * 16).toFixed(2)}deg`)
      el.style.setProperty("--hrx", `${(-py * 10).toFixed(2)}deg`)
      el.style.setProperty("--hpx", `${(px * 26).toFixed(1)}px`)
      el.style.setProperty("--hpy", `${(py * 16).toFixed(1)}px`)
    })
  }
  const onLeave = () => {
    const el = stageRef.current
    if (!el) return
    el.style.setProperty("--hry", "0deg")
    el.style.setProperty("--hrx", "0deg")
    el.style.setProperty("--hpx", "0px")
    el.style.setProperty("--hpy", "0px")
  }

  return (
    <div>
      <div
        className="cj-hero-stage"
        onPointerMove={onMove}
        onPointerLeave={() => { onLeave(); setPaused(false) }}
        onPointerEnter={() => setPaused(true)}
      >
        <div ref={stageRef} className="cj-hero-3d">
          <div className="cj-hero-arch" aria-hidden="true" />
          <div className="cj-hero-watermark" aria-hidden="true">
            لمسة
          </div>
          <div className="cj-hero-sparkles" aria-hidden="true" />
          <div className="cj-hero-glow" aria-hidden="true" />
          <div className="cj-hero-ring" aria-hidden="true" />
          <div className="cj-hero-floor" aria-hidden="true" />
          {products.map((pr, i) => (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              key={pr.img}
              src={pr.img}
              alt={pr.name}
              width={pr.w}
              height={1200}
              fetchPriority={i === 0 ? "high" : "low"}
              loading={i === 0 ? "eager" : "lazy"}
              className={`cj-hero-cutout ${i === active ? "cj-hero-on" : "cj-hero-off"}`}
            />
          ))}
          {chips.map((chip, i) => (
            <span key={chip} className={`cj-hero-chip cj-hero-chip-${i + 1}`}>
              {chip}
            </span>
          ))}
          <LocalizedClientLink
            href={product.href}
            className="cj-hero-tag"
          >
            <span className="cj-hero-tag-label">✦ {featured}</span>
            <span className="cj-hero-tag-name" key={product.name}>{product.name}</span>
            <span className="cj-hero-tag-price" dir="ltr">
              {product.price}
            </span>
          </LocalizedClientLink>
        </div>
      </div>
      <div className="mt-1 flex items-center justify-center gap-2" role="tablist" aria-label={featured}>
        {products.map((pr, i) => (
          <button key={pr.img} type="button" role="tab" aria-selected={i === active} aria-label={pr.name}
            onClick={() => setActive(i)}
            className={`h-2 rounded-full transition-all duration-500 ${i === active ? "w-8 bg-[#ccff00]" : "w-2 bg-[#3a3a44] hover:bg-[#55555f]"}`} />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3 text-center">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-[#30303a] bg-[#1a1a20]/80 px-2 py-3 backdrop-blur"
          >
            <div className="text-2xl font-black text-[#ccff00]" dir="ltr">
              <Counter to={s.value} suffix={s.suffix} />
            </div>
            <div className="mt-1 text-[11px] leading-4 text-[#b8b8c0]">
              {s.label}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-[#8a8a94]">✦ {dragHint}</p>
    </div>
  )
}
