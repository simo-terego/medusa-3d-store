"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { updateLocale } from "@lib/data/locale-actions"
import { DEFAULT_LOCALE, ENGLISH_LOCALE, FRENCH_LOCALE, normalizeLocale } from "@lib/i18n"
import { clx } from "@modules/common/components/ui"

/**
 * Visible language choice in the header. Arabic is the default;
 * the customer can switch to French (choice is kept in a cookie).
 */
const LanguageToggle = ({ currentLocale }: { currentLocale?: string | null }) => {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const current = normalizeLocale(currentLocale)

  const choose = (locale: string) => {
    if (locale === current) return
    startTransition(async () => {
      await updateLocale(locale)
      router.refresh()
    })
  }

  const buttonClass = (active: boolean) =>
    clx(
      "px-2 py-1 rounded-rounded transition-colors",
      active
        ? "bg-ui-bg-base text-ui-fg-base font-semibold shadow-sm"
        : "text-ui-fg-subtle hover:text-ui-fg-base"
    )

  return (
    <div
      className="flex items-center gap-x-1 rounded-rounded bg-ui-bg-subtle p-1 text-small-regular"
      role="group"
      aria-label="Language / اللغة"
      data-testid="language-toggle"
    >
      <button
        type="button"
        disabled={isPending}
        onClick={() => choose(DEFAULT_LOCALE)}
        className={buttonClass(current === DEFAULT_LOCALE)}
        aria-pressed={current === DEFAULT_LOCALE}
      >
        العربية
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => choose(FRENCH_LOCALE)}
        className={buttonClass(current === FRENCH_LOCALE)}
        aria-pressed={current === FRENCH_LOCALE}
      >
        Français
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => choose(ENGLISH_LOCALE)}
        className={buttonClass(current === ENGLISH_LOCALE)}
        aria-pressed={current === ENGLISH_LOCALE}
      >
        English
      </button>
    </div>
  )
}

export default LanguageToggle
