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
