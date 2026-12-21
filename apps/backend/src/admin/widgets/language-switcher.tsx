import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useTranslation } from "react-i18next"
import { useEffect, useState } from "react"

const LANGS = [
  { code: "ar", label: "العربية" },
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
]


const SIDEBAR_CSS = `
nav.py-3 a svg { width: 18px; height: 18px; flex: none; }
a[href="/app/settings"] { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/orders"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-power"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/products"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/inventory"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/settings"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/price-lists"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/promotions"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/customers"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/pixels"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-sync"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-analytics"]) { display: none !important; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod"]) { order: 1; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-orders"]) { order: 2; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-pos"]) { order: 3; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-alerts"]) { order: 4; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-profits"]) { order: 5; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-ops"]) { order: 6; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-products"]) { order: 7; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-customers"]) { order: 8; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-analytics"]) { order: 9; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-sync"]) { order: 10; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/store-settings"]) { order: 11; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/pixels"]) { order: 12; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-roles"]) { order: 12; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/cod-promos"]) { order: 11; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/products"]) { order: 90; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/inventory"]) { order: 91; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/customers"]) { order: 14; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/promotions"]) { order: 15; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/price-lists"]) { order: 16; }
nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/settings"]) { order: 17; }
`

const HREF_MODULE: Record<string,string> = { cod:"dashboard", "cod-orders":"orders", "cod-pos":"pos", "cod-alerts":"alerts", "cod-profits":"profits", "cod-ops":"ops", "cod-products":"products_stock", "cod-customers":"customers", "cod-analytics":"dashboard", "cod-sync":"ops", "store-settings":"store_settings", pixels:"store_settings", "cod-roles":"roles", products:"products_stock", inventory:"products_stock", customers:"customers", promotions:"promotions", "price-lists":"promotions", settings:"store_settings", "cod-promos":"promotions" }

// Theme toggle beside the notification bell (Simo 2026-12-21):
// dark / light / auto (device), persisted, whole panel + COD pages.
type ThemeMode = "dark" | "light" | "auto"
const THEME_KEY = "lamsa_admin_theme"
const effectiveTheme = (mode: ThemeMode) =>
  mode === "auto"
    ? window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"
    : mode
const applyAdminTheme = (mode: ThemeMode) => {
  const eff = effectiveTheme(mode)
  const root = document.documentElement
  root.classList.toggle("dark", eff === "dark")
  root.classList.toggle("light", eff === "light")
  root.dataset.theme = eff
  root.style.colorScheme = eff
}
const ThemeToggle = () => {
  const [mode, setMode] = useState<ThemeMode>("dark")
  useEffect(() => {
    let saved: ThemeMode = "dark"
    try { saved = (localStorage.getItem(THEME_KEY) as ThemeMode) || "dark" } catch {}
    setMode(saved)
    applyAdminTheme(saved)
    const mq = window.matchMedia("(prefers-color-scheme: light)")
    const onMq = () => {
      let cur: ThemeMode = "dark"
      try { cur = (localStorage.getItem(THEME_KEY) as ThemeMode) || "dark" } catch {}
      if (cur === "auto") applyAdminTheme("auto")
    }
    mq.addEventListener("change", onMq)
    // Medusa may reset the dark class on navigation; keep our choice.
    const obs = new MutationObserver(() => {
      let cur: ThemeMode = "dark"
      try { cur = (localStorage.getItem(THEME_KEY) as ThemeMode) || "dark" } catch {}
      const eff = effectiveTheme(cur)
      if (document.documentElement.classList.contains("dark") !== (eff === "dark")) {
        obs.disconnect(); applyAdminTheme(cur); obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
      }
    })
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => { mq.removeEventListener("change", onMq); obs.disconnect() }
  }, [])
  const cycle = () => {
    const next: ThemeMode = mode === "dark" ? "light" : mode === "light" ? "auto" : "dark"
    setMode(next)
    try { localStorage.setItem(THEME_KEY, next) } catch {}
    applyAdminTheme(next)
  }
  const label = mode === "dark" ? "داكن" : mode === "light" ? "فاتح" : "تلقائي"
  const icon = mode === "dark" ? "🌙" : mode === "light" ? "☀️" : "◐"
  return (
    <button
      onClick={cycle}
      aria-label={label}
      title={label}
      data-testid="admin-theme-toggle"
      style={{
        cursor: "pointer", borderRadius: 999, padding: "4px 10px", fontSize: 12,
        fontWeight: 700, border: "1px solid rgba(128,128,128,.45)",
        background: "transparent", color: "inherit",
        display: "inline-flex", gap: 5, alignItems: "center",
      }}
    >
      <span aria-hidden="true">{icon}</span>{label}
    </button>
  )
}

const LanguageSwitcher = () => {
  const [hideCss, setHideCss] = useState("")
  useEffect(() => {
    fetch("/admin/roles", { credentials: "include" }).then(r => r.ok ? r.json() : null).then(d => {
      if (!d?.me || d.me.full) return
      try { localStorage.setItem("lamsa_perms", JSON.stringify(d.me.perms)) } catch {}
      setHideCss(Object.entries(HREF_MODULE).filter(([,m]) => (d.me.perms[m] ?? 0) < 1)
        .map(([h]) => `nav.py-3 div.flex.flex-col > div:has(> div.w-full > a[href="/app/${h}"]) { display: none !important; }`).join("\n"))
    }).catch(() => {})
  }, [])
  const { i18n } = useTranslation()
  const current = (i18n.language || "ar").slice(0, 2)

  const apply = async (code: string) => {
    await i18n.changeLanguage(code)
    try { document.documentElement.dir = code === "ar" ? "rtl" : "ltr"; document.documentElement.lang = code } catch {}
  }
  // Whole panel follows the saved language, not only the COD page.
  useEffect(() => {
    let saved = "ar"
    try { saved = localStorage.getItem("cod_admin_lang") || "ar" } catch {}
    if (["ar","fr","en"].includes(saved) && (i18n.language || "").slice(0,2) !== saved) apply(saved)
    else { try { document.documentElement.dir = saved === "ar" ? "rtl" : "ltr" } catch {} }
    const onLang = (e: any) => { if (e.detail) apply(e.detail) }
    window.addEventListener("lamsa-lang", onLang)
    return () => window.removeEventListener("lamsa-lang", onLang)
  }, [])
  const switchLang = async (code: string) => {
    try { localStorage.setItem("cod_admin_lang", code) } catch {}
    await apply(code)
    window.dispatchEvent(new CustomEvent("lamsa-lang", { detail: code }))
  }

  return (
    <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
      <style>{SIDEBAR_CSS + hideCss}</style>
      <ThemeToggle />
      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => switchLang(l.code)}
          style={{
            cursor: "pointer",
            borderRadius: 999,
            padding: "4px 10px",
            fontSize: 12,
            fontWeight: 700,
            border: "1px solid rgba(128,128,128,.45)",
            background: current === l.code ? "#ccff00" : "transparent",
            color: current === l.code ? "#111" : "inherit",
          }}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}

export const config = defineWidgetConfig({ zone: "topbar" })

export default LanguageSwitcher
