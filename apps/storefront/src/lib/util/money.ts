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
  locale = "ar-MA",
}: ConvertToLocaleParams) => {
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
