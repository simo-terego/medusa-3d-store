import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getRegion } from "@lib/data/regions"
import { getLocale } from "@lib/data/locale-actions"
import StoreTemplate from "@modules/store/templates"

export const metadata: Metadata = {
  title: "كل المنتجات | لمسة — LAMSA",
  description: "ملابس نسائية ورجالية، توصيل مجاني والدفع عند الاستلام في المغرب.",
}

export default async function StorePage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const region = await getRegion(countryCode)

  if (!region) {
    notFound()
  }

  const locale = await getLocale()
  return (
    <StoreTemplate currencyCode={region.currency_code} currentLocale={locale} />
  )
}
