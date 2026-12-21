import { isEmpty } from "./isEmpty"

type ConvertToLocaleParams = {
  amount: number
  currency_code: string
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  locale?: string
}

export const convertToLocale = ({
  amount,
  currency_code,
  minimumFractionDigits,
  maximumFractionDigits,
  locale,
}: ConvertToLocaleParams) => {
  // Callers that don't pass a locale (cart/checkout/order/account) follow
  // the customer's language cookie in the browser: ar د.م. / fr DH.
  if (!locale && typeof document !== "undefined") {
    const match = document.cookie.match(/(?:^|;\s*)_medusa_locale=([^;]+)/)
    locale = match ? decodeURIComponent(match[1]) : undefined
  }
  locale = locale || "ar-MA"
  if (currency_code?.toLowerCase() === "mad") {
    const suffix = locale.startsWith("fr") ? "DH" : locale.startsWith("en") ? "MAD" : "د.م."
    return `${new Intl.NumberFormat(locale, { minimumFractionDigits, maximumFractionDigits }).format(amount)} ${suffix}`
  }
  return currency_code && !isEmpty(currency_code)
    ? new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency_code,
        minimumFractionDigits,
        maximumFractionDigits,
      }).format(amount)
    : amount.toString()
}
