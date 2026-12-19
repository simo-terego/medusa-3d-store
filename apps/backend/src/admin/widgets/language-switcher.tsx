import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useTranslation } from "react-i18next"

const LANGS = [
  { code: "ar", label: "العربية" },
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
]

const LanguageSwitcher = () => {
  const { i18n } = useTranslation()
  const current = (i18n.language || "ar").slice(0, 2)

  const switchLang = async (code: string) => {
    try {
      localStorage.setItem("cod_admin_lang", code)
    } catch {}
    await i18n.changeLanguage(code)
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
