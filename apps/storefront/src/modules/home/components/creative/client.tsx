"use client"

import {
  cs,
  onListsChanged,
  pushRecent,
  readList,
  removeFromList,
  type Snapshot,
} from "@lib/client-store"
import { COD_CITIES, zoneForCity, FREE_SHIPPING_THRESHOLD_MAD } from "@lib/cod"
import { addToCart } from "@lib/data/cart"
import { notifyCartUpdated } from "@lib/util/cart-events"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"

/* ---------- wishlist nav link with live count ---------- */
export function WishlistNavLink({ currentLocale }: { currentLocale?: string | null }) {
  const s = cs(currentLocale)
  const [count, setCount] = useState(0)
  useEffect(() => {
    const sync = () => setCount(readList("wishlist").length)
    sync()
    return onListsChanged(sync)
  }, [])
  return (
    <LocalizedClientLink
      href="/wishlist"
      aria-label={s.wishlist}
      title={s.wishlist}
      className="relative flex items-center text-lg hover:text-[#ff4d6d]"
      data-testid="nav-wishlist-link"
    >
      ♡
      {count > 0 && (
        <span className="absolute -top-2 -end-3 rounded-full bg-[#ff4d6d] px-1.5 text-[10px] font-black text-white">
          {count}
        </span>
      )}
    </LocalizedClientLink>
  )
}

/* ---------- compare bar + modal ---------- */
export function CompareBar({ currentLocale }: { currentLocale?: string | null }) {
  const s = cs(currentLocale)
  const [items, setItems] = useState<Snapshot[]>([])
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const sync = () => setItems(readList("compare"))
    sync()
    return onListsChanged(sync)
  }, [])
  if (!items.length) return null
  return (
    <>
      <div className="fixed bottom-4 inset-x-3 z-[60] mx-auto flex max-w-xl items-center gap-2 rounded-2xl border border-[#30303a] bg-[#1a1a20]/95 p-2 shadow-2xl backdrop-blur small:inset-x-auto">
        <div className="flex -space-x-2 rtl:space-x-reverse">
          {items.map((p) =>
            p.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.handle} src={p.thumbnail} alt={p.title} loading="lazy" decoding="async" className="h-10 w-10 rounded-lg border border-[#30303a] object-cover" />
            ) : null
          )}
        </div>
        <span className="text-sm font-bold text-[#f2f2f2]">{s.compare} ({items.length}/4)</span>
        <button
          onClick={() => setOpen(true)}
          disabled={items.length < 2}
          className="ms-auto rounded-full bg-[#ccff00] px-4 py-2 text-sm font-black text-black disabled:opacity-40"
        >
          {s.compareNow}
        </button>
        <button
          onClick={() => items.forEach((p) => removeFromList("compare", p.handle))}
          className="rounded-full border border-[#30303a] px-3 py-2 text-xs font-bold text-[#c9c9d1]"
        >
          {s.compareClear}
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-3 small:items-center" onClick={() => setOpen(false)}>
          <div
            className="max-h-[88vh] w-full max-w-3xl overflow-auto rounded-3xl border border-[#30303a] bg-[#121216] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xl font-black text-[#f2f2f2]">{s.compareTitle}</h3>
              <button onClick={() => setOpen(false)} className="rounded-full border border-[#30303a] px-3 py-1 text-[#f2f2f2]">✕</button>
            </div>
            <div className={`grid gap-3 ${items.length > 2 ? "grid-cols-2 small:grid-cols-4" : "grid-cols-2"}`}>
              {items.map((p) => (
                <div key={p.handle} className="rounded-2xl border border-[#30303a] bg-[#1a1a20] p-2">
                  {p.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.thumbnail} alt={p.title} loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded-xl object-cover" />
                  )}
                  <div className="mt-2 line-clamp-2 min-h-10 text-sm font-bold text-[#f2f2f2]">{p.title}</div>
                  <div className="font-black text-[#ccff00]">{p.price}</div>
                  <LocalizedClientLink
                    href={`/products/${p.handle}`}
                    className="mt-2 flex h-9 items-center justify-center rounded-md bg-[#ccff00] text-sm font-black text-black"
                  >
                    {s.view}
                  </LocalizedClientLink>
                  <button
                    onClick={() => removeFromList("compare", p.handle)}
                    className="mt-1.5 w-full text-xs font-bold text-[#a7a7b3] hover:text-[#ff4d6d]"
                  >
                    {s.remove}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/* ---------- recently viewed ---------- */
export function RecordRecent({ item }: { item: Snapshot }) {
  useEffect(() => {
    pushRecent(item)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.handle])
  return null
}

export function RecentlyViewed({ currentLocale }: { currentLocale?: string | null }) {
  const s = cs(currentLocale)
  const [items, setItems] = useState<Snapshot[]>([])
  useEffect(() => {
    const sync = () => setItems(readList("recent"))
    sync()
    return onListsChanged(sync)
  }, [])
  if (items.length < 2) return null
  return (
    <section className="content-container py-8" data-testid="recently-viewed">
      <h2 className="mb-4 text-2xl font-black text-[#f2f2f2]">👀 {s.recent}</h2>
      <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
        {items.map((p) => (
          <LocalizedClientLink
            key={p.handle}
            href={`/products/${p.handle}`}
            className="w-36 shrink-0 rounded-2xl border border-[#30303a] bg-[#1a1a20] p-2 transition hover:border-[#ccff00]"
          >
            {p.thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.thumbnail} alt={p.title} loading="lazy" className="aspect-[4/5] w-full rounded-xl object-cover" />
            )}
            <div className="mt-2 line-clamp-2 min-h-10 text-sm font-bold text-[#f2f2f2]">{p.title}</div>
            <div className="font-black text-[#ccff00]">{p.price}</div>
          </LocalizedClientLink>
        ))}
      </div>
    </section>
  )
}

/* ---------- flash countdown ---------- */
export function FlashCountdown({
  endsAt,
  currentLocale,
}: {
  endsAt: string
  currentLocale?: string | null
}) {
  const s = cs(currentLocale)
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, new Date(endsAt).getTime() - Date.now()))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [endsAt])
  if (left === null) return null
  const d = Math.floor(left / 86400000)
  const h = Math.floor((left % 86400000) / 3600000)
  const m = Math.floor((left % 3600000) / 60000)
  const sec = Math.floor((left % 60000) / 1000)
  const cells: [number, string][] = [
    [d, s.days],
    [h, s.hours],
    [m, s.minutes],
    [sec, s.seconds],
  ]
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <span className="text-sm font-bold text-[#a7a7b3]" dir="auto">{s.flashEnds}</span>
      {cells.map(([v, label]) => (
        <span key={label} className="rounded-xl bg-[#ccff00] px-2 py-1 text-center font-black text-black">
          {String(v).padStart(2, "0")}
          <span className="block text-[9px] font-bold leading-none">{label}</span>
        </span>
      ))}
    </div>
  )
}

/* ---------- size finder quiz ---------- */
export function SizeFinder({ currentLocale }: { currentLocale?: string | null }) {
  const s = cs(currentLocale)
  const [height, setHeight] = useState(165)
  const [weight, setWeight] = useState(65)
  const [fit, setFit] = useState<"slim" | "normal" | "loose">("normal")
  const size = useMemo(() => {
    // BMI-based guide for S..3XL women's clothing, fit shifts one step.
    const bmi = weight / Math.pow(height / 100, 2)
    const sizes = ["S", "M", "L", "XL", "2XL", "3XL"]
    let i = bmi < 19 ? 0 : bmi < 22 ? 1 : bmi < 25.5 ? 2 : bmi < 29 ? 3 : bmi < 33 ? 4 : 5
    if (fit === "loose") i = Math.min(5, i + 1)
    if (fit === "slim") i = Math.max(0, i - 1)
    return sizes[i]
  }, [height, weight, fit])
  const inputCls =
    "w-full rounded-xl border border-[#30303a] bg-[#121216] px-3 py-2 font-bold text-[#f2f2f2] outline-none focus:border-[#ccff00]"
  return (
    <div className="rounded-3xl border border-[#30303a] bg-[#1a1a20] p-5">
      <h3 className="text-xl font-black text-[#f2f2f2]">📏 {s.sizeFinder}</h3>
      <p className="mt-1 text-sm text-[#a7a7b3]">{s.sizeFinderText}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="text-sm font-bold text-[#c9c9d1]">
          {s.height}
          <input type="number" min={130} max={200} value={height} onChange={(e) => setHeight(+e.target.value || 165)} className={inputCls} />
        </label>
        <label className="text-sm font-bold text-[#c9c9d1]">
          {s.weight}
          <input type="number" min={35} max={160} value={weight} onChange={(e) => setWeight(+e.target.value || 65)} className={inputCls} />
        </label>
      </div>
      <div className="mt-3 flex gap-2">
        {(
          [
            ["slim", s.fitSlim],
            ["normal", s.fitNormal],
            ["loose", s.fitLoose],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            onClick={() => setFit(v)}
            className={`flex-1 rounded-full px-3 py-2 text-sm font-black transition ${fit === v ? "bg-[#ccff00] text-black" : "border border-[#30303a] text-[#c9c9d1]"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#121216] p-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ccff00] text-xl font-black text-black">{size}</span>
        <div>
          <div className="font-black text-[#f2f2f2]">{s.yourSize}: {size}</div>
          <div className="text-xs text-[#a7a7b3]">{s.sizeNote}</div>
        </div>
      </div>
    </div>
  )
}

/* ---------- delivery estimator ---------- */
export function DeliveryEstimator({ currentLocale }: { currentLocale?: string | null }) {
  const s = cs(currentLocale)
  const [city, setCity] = useState(COD_CITIES[0].city)
  const zone = zoneForCity(city)
  const eta = new Date(Date.now() + 2 * 86400000)
  const etaLabel = eta.toLocaleDateString(
    (currentLocale || "ar").startsWith("fr") ? "fr-MA" : (currentLocale || "ar").startsWith("en") ? "en-MA" : "ar-MA",
    { weekday: "long", day: "numeric", month: "long" }
  )
  return (
    <div className="rounded-3xl border border-[#30303a] bg-[#1a1a20] p-5">
      <h3 className="text-xl font-black text-[#f2f2f2]">🚚 {s.deliveryEst}</h3>
      <p className="mt-1 text-sm text-[#a7a7b3]">{s.deliveryText}</p>
      <label className="mt-4 block text-sm font-bold text-[#c9c9d1]">
        {s.city}
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#30303a] bg-[#121216] px-3 py-2.5 font-bold text-[#f2f2f2] outline-none focus:border-[#ccff00]"
        >
          {COD_CITIES.map((c) => (
            <option key={c.city} value={c.city}>{c.city}</option>
          ))}
        </select>
      </label>
      <div className="mt-4 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-2xl bg-[#121216] p-3">
          <div className="text-xs font-bold text-[#a7a7b3]">{s.deliveryFee}</div>
          <div className="text-xl font-black text-[#ccff00]">{zone.feeMad} {(currentLocale || "ar").startsWith("fr") ? "DH" : (currentLocale || "ar").startsWith("en") ? "MAD" : "د.م."}</div>
        </div>
        <div className="rounded-2xl bg-[#121216] p-3">
          <div className="text-xs font-bold text-[#a7a7b3]">{s.deliveryEta}</div>
          <div className="font-black text-[#f2f2f2]">{etaLabel}</div>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[#a7a7b3]">
        {s.deliveryFree} · {FREE_SHIPPING_THRESHOLD_MAD}+ · {s.deliveryCod}
      </p>
    </div>
  )
}

/* ---------- shop-the-look add button ---------- */
export function AddLookButton({
  variantIds,
  currentLocale,
}: {
  variantIds: string[]
  currentLocale?: string | null
}) {
  const s = cs(currentLocale)
  const countryCode = useParams().countryCode as string
  const [state, setState] = useState<"idle" | "busy" | "done">("idle")
  const add = async () => {
    setState("busy")
    try {
      for (const variantId of variantIds) {
        await addToCart({ variantId, quantity: 1, countryCode })
      }
      notifyCartUpdated()
      setState("done")
      setTimeout(() => setState("idle"), 2500)
    } catch {
      setState("idle")
    }
  }
  return (
    <button
      onClick={add}
      disabled={state === "busy"}
      className="cj-btn mt-3 flex h-11 w-full items-center justify-center rounded-full bg-[#ccff00] font-black text-black disabled:opacity-50"
    >
      {state === "done" ? s.lookAdded : state === "busy" ? "…" : `🛍️ ${s.addLook}`}
    </button>
  )
}

/* ---------- theme toggle: dark / light / auto (Simo 2026-12-21) ---------- */
type ThemeMode = "dark" | "light" | "auto"
const THEME_KEY = "lamsa_theme"
export function applyTheme(mode: ThemeMode) {
  const effective =
    mode === "auto"
      ? window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark"
      : mode
  document.documentElement.dataset.theme = effective
  document.documentElement.style.colorScheme = effective
}
export function ThemeToggle({ currentLocale }: { currentLocale?: string | null }) {
  const fr = (currentLocale || "ar").startsWith("fr")
  const [mode, setMode] = useState<ThemeMode>("dark")
  useEffect(() => {
    const saved = (localStorage.getItem(THEME_KEY) as ThemeMode) || "dark"
    setMode(saved)
    applyTheme(saved)
    const mq = window.matchMedia("(prefers-color-scheme: light)")
    const onChange = () => {
      if ((localStorage.getItem(THEME_KEY) || "dark") === "auto") applyTheme("auto")
    }
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])
  const cycle = () => {
    const next: ThemeMode = mode === "dark" ? "light" : mode === "light" ? "auto" : "dark"
    setMode(next)
    try { localStorage.setItem(THEME_KEY, next) } catch {}
    applyTheme(next)
  }
  const label =
    mode === "dark" ? (fr ? "Sombre" : "داكن") : mode === "light" ? (fr ? "Clair" : "فاتح") : fr ? "Auto" : "تلقائي"
  const icon = mode === "dark" ? "🌙" : mode === "light" ? "☀️" : "◐"
  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={label}
      title={label}
      data-testid="theme-toggle"
      className="flex items-center gap-1 rounded-full border border-[#30303a] px-2.5 py-1 text-sm hover:border-[#ccff00]"
    >
      <span aria-hidden="true">{icon}</span>
      <span className="hidden text-xs font-bold small:inline">{label}</span>
    </button>
  )
}
