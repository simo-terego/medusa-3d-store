"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Interactive 3D hero visual (Simo 2026-12-19): layered product photo
 * with mouse/touch parallax tilt, floating trust chips, rotating ring
 * and animated counters. Pure CSS transforms — no 3D library download,
 * the real GLB viewer stays lazy on product pages.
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
  title,
  text,
  imageAlt,
  chips,
  stats,
  dragHint,
}: {
  title: string
  text: string
  imageAlt: string
  chips: string[]
  stats: { value: number; suffix: string; label: string }[]
  dragHint: string
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const raf = useRef(0)

  const onMove = (e: React.PointerEvent) => {
    const el = stageRef.current
    if (!el || raf.current) return
    const { clientX, clientY } = e
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const r = el.getBoundingClientRect()
      const px = (clientX - r.left) / r.width - 0.5
      const py = (clientY - r.top) / r.height - 0.5
      el.style.setProperty("--hry", `${(px * 14).toFixed(2)}deg`)
      el.style.setProperty("--hrx", `${(-py * 12).toFixed(2)}deg`)
      el.style.setProperty("--hpx", `${(px * 18).toFixed(1)}px`)
      el.style.setProperty("--hpy", `${(py * 14).toFixed(1)}px`)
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
    <div className="cj-hero-stage" onPointerMove={onMove} onPointerLeave={onLeave}>
      <div ref={stageRef} className="cj-hero-3d">
        <div className="cj-hero-ring" aria-hidden="true" />
        <div className="cj-hero-card">
          <h2 className="text-2xl font-bold text-[#f2f2f2]">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-[#b8b8c0]">{text}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://drive.google.com/thumbnail?id=1RQUOOy-dzaCi2mSCrBUvBKzHe_aY5p9d&sz=w900"
            alt={imageAlt}
            loading="lazy"
            className="mt-4 aspect-[4/3] w-full rounded-2xl object-cover object-top"
          />
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-[#30303a] bg-[#121216]/70 px-2 py-3"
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
        </div>
        {chips.map((chip, i) => (
          <span key={chip} className={`cj-hero-chip cj-hero-chip-${i + 1}`}>
            {chip}
          </span>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-[#8a8a94]">✦ {dragHint}</p>
    </div>
  )
}
