import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useTranslation } from "react-i18next"
import { useEffect } from "react"

const LANGS = [
  { code: "ar", label: "العربية" },
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
]

const LanguageSwitcher = () => {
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
