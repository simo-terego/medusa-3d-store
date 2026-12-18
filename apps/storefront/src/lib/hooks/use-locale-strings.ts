"use client"

import { useEffect, useState } from "react"
import { normalizeLocale, Strings, t } from "@lib/i18n"

/** Client-side strings following the customer's language cookie (ar default). */
export const useLocaleStrings = (): Strings => {
  const [strings, setStrings] = useState<Strings>(() => t(null))
  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)_medusa_locale=([^;]+)/)
    setStrings(t(normalizeLocale(match ? decodeURIComponent(match[1]) : null)))
  }, [])
  return strings
}

export const useStoreLocale = (): "ar" | "fr" | "en" => {
  const [locale, setLocale] = useState<"ar" | "fr" | "en">("ar")
  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)_medusa_locale=([^;]+)/)
    const v = normalizeLocale(match ? decodeURIComponent(match[1]) : null)
    setLocale(v === "fr-FR" ? "fr" : v === "en-US" ? "en" : "ar")
  }, [])
  return locale
}
