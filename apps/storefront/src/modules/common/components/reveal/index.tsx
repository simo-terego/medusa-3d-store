"use client"

import { ReactNode, useEffect, useRef, useState } from "react"

/**
 * Fade-up entrance when scrolled into view (IntersectionObserver).
 * Staggers by position among siblings so a grid row cascades.
 * Respects prefers-reduced-motion via CSS (.cj-reveal in globals.css).
 */
export default function Reveal({
  children,
  className = "",
  ...rest
}: {
  children: ReactNode
  className?: string
  [key: string]: unknown
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [delay, setDelay] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const siblings = el.parentElement
      ? Array.from(el.parentElement.children)
      : []
    setDelay((Math.max(siblings.indexOf(el), 0) % 5) * 70)
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${delay}ms` : "0ms" }}
      className={`cj-reveal ${visible ? "cj-visible" : ""} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
