"use client"

import {
  GOOGLE_TAG_ID,
  META_PIXEL_ID,
  TIKTOK_PIXEL_ID,
  pixelsEnabled,
  trackPixel,
} from "@lib/pixels"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

/** Lazy-loads Meta/Google/TikTok pixels (only when IDs are set) + PageView. */
export default function PixelLoader() {
  const pathname = usePathname()
  const loaded = useRef(false)

  useEffect(() => {
    if (!pixelsEnabled() || loaded.current) return
    if (navigator.doNotTrack === "1") return
    loaded.current = true
    const load = () => {
      const w = window as any
      if (META_PIXEL_ID && !w.fbq) {
        w.fbq = function (...args: any[]) {
          w.fbq.callMethod
            ? w.fbq.callMethod(...args)
            : w.fbq.queue.push(args)
        }
        w.fbq.queue = []
        w.fbq.loaded = true
        const s = document.createElement("script")
        s.async = true
        s.src = "https://connect.facebook.net/en_US/fbevents.js"
        document.head.appendChild(s)
        w.fbq("init", META_PIXEL_ID)
      }
      if (GOOGLE_TAG_ID && !w.gtag) {
        const s = document.createElement("script")
        s.async = true
        s.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`
        document.head.appendChild(s)
        w.dataLayer = w.dataLayer || []
        w.gtag = function (...args: any[]) {
          w.dataLayer.push(args)
        }
        w.gtag("js", new Date())
        w.gtag("config", GOOGLE_TAG_ID)
      }
      if (TIKTOK_PIXEL_ID && !w.ttq) {
        w.ttq = []
        const methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"]
        methods.forEach((m) => {
          w.ttq[m] = (...args: any[]) => w.ttq.push([m, ...args])
        })
        const s = document.createElement("script")
        s.async = true
        s.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${TIKTOK_PIXEL_ID}&lib=ttq`
        document.head.appendChild(s)
        w.ttq.load?.(TIKTOK_PIXEL_ID)
      }
      trackPixel("PageView")
    }
    const idle =
      "requestIdleCallback" in window
        ? (window as any).requestIdleCallback(load, { timeout: 3000 })
        : setTimeout(load, 1500)
    return () => {
      if ("cancelIdleCallback" in window)
        (window as any).cancelIdleCallback(idle)
    }
  }, [])

  useEffect(() => {
    if (loaded.current) trackPixel("PageView")
  }, [pathname])

  return null
}
