"use client"

import { useEffect, useRef, useState } from "react"

/**
 * LAMSA motion layer (Simo 2026-12-19): cursor glow, 3D card tilt,
 * magnetic buttons, scroll progress, back-to-top.
 * One delegated listener set, rAF-throttled, transform/opacity only.
 * Desktop fine-pointer only for glow/tilt/magnetic; respects
 * prefers-reduced-motion.
 */
export default function Fx({ backTopLabel }: { backTopLabel: string }) {
  const glowRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [showTop, setShowTop] = useState(false)

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const fine = window.matchMedia("(pointer: fine)").matches
    let raf = 0
    let glowRaf = 0
    let lastCard: HTMLElement | null = null
    let lastBtn: HTMLElement | null = null
    // Smooth mouse-follow glow (Simo 2026-12-22): the glow lerps
    // toward the cursor with a soft lag instead of snapping to it.
    const glowPos = { x: -260, y: -260 }
    const glowTarget = { x: -260, y: -260 }
    let glowSeen = false

    const glowLoop = () => {
      glowRaf = 0
      const dx = glowTarget.x - glowPos.x
      const dy = glowTarget.y - glowPos.y
      glowPos.x += dx * 0.085
      glowPos.y += dy * 0.085
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${glowPos.x.toFixed(1)}px, ${glowPos.y.toFixed(1)}px, 0)`
      }
      // Keep animating only while still catching up (light on CPU).
      if (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4) {
        glowRaf = requestAnimationFrame(glowLoop)
      }
    }
    const moveGlow = (clientX: number, clientY: number) => {
      glowTarget.x = clientX - 260
      glowTarget.y = clientY - 260
      if (!glowSeen) {
        // First sighting: start at the cursor, no sweep from corner.
        glowSeen = true
        glowPos.x = glowTarget.x
        glowPos.y = glowTarget.y
      }
      if (glowRef.current) glowRef.current.style.opacity = "1"
      if (!glowRaf) glowRaf = requestAnimationFrame(glowLoop)
    }

    const resetCard = () => {
      if (lastCard) {
        lastCard.style.setProperty("--rx", "0deg")
        lastCard.style.setProperty("--ry", "0deg")
        lastCard = null
      }
    }
    const resetBtn = () => {
      if (lastBtn) {
        lastBtn.style.removeProperty("translate")
        lastBtn = null
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") moveGlow(e.clientX, e.clientY)
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const card = (e.target as HTMLElement).closest?.(
          ".cj-card"
        ) as HTMLElement | null
        if (card !== lastCard) resetCard()
        if (card) {
          const r = card.getBoundingClientRect()
          const px = (e.clientX - r.left) / r.width - 0.5
          const py = (e.clientY - r.top) / r.height - 0.5
          card.style.setProperty("--ry", `${(px * 3).toFixed(2)}deg`)
          card.style.setProperty("--rx", `${(-py * 3).toFixed(2)}deg`)
          card.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`)
          card.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`)
          lastCard = card
        }
        // Product-card buttons stay still (Simo 2026-12-22: calm hover
        // only, no shake) — magnetic pull applies elsewhere only.
        const btn = (e.target as HTMLElement).closest?.(
          ".cj-btn:not(.cj-card .cj-btn)"
        ) as HTMLElement | null
        if (btn !== lastBtn) resetBtn()
        if (btn) {
          const r = btn.getBoundingClientRect()
          const dx = (e.clientX - (r.left + r.width / 2)) * 0.12
          const dy = (e.clientY - (r.top + r.height / 2)) * 0.22
          btn.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`
          lastBtn = btn
        }
      })
    }
    const onLeave = () => {
      resetCard()
      resetBtn()
      if (glowRef.current) glowRef.current.style.opacity = "0"
    }
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      const p = max > 0 ? Math.min(scrollY / max, 1) : 0
      if (barRef.current)
        barRef.current.style.transform = `scaleX(${p})`
      setShowTop(scrollY > 900)
    }
    onScroll()
    addEventListener("scroll", onScroll, { passive: true })
    if (fine && !reduced) {
      addEventListener("pointermove", onMove, { passive: true })
      document.documentElement.addEventListener("pointerleave", onLeave)
    }
    return () => {
      removeEventListener("scroll", onScroll)
      removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      if (raf) cancelAnimationFrame(raf)
      if (glowRaf) cancelAnimationFrame(glowRaf)
    }
  }, [])

  return (
    <>
      <div ref={barRef} className="cj-progress" aria-hidden="true" />
      <div ref={glowRef} className="cj-cursor-glow" aria-hidden="true" />
      <button
        type="button"
        aria-label={backTopLabel}
        title={backTopLabel}
        onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
        className={`cj-back-top ${showTop ? "cj-back-top-on" : ""}`}
      >
        ↑
      </button>
    </>
  )
}
