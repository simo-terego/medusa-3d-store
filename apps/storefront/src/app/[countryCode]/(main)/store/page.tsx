import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getRegion } from "@lib/data/regions"
import { getLocale } from "@lib/data/locale-actions"
import StoreTemplate from "@modules/store/templates"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  const fr = locale.startsWith("fr")
  const en = locale.startsWith("en")
  return {
    title: fr
      ? "Tous les produits | LAMSA"
      : en
        ? "All products | LAMSA"
        : "كل المنتجات | لمسة — LAMSA",
    description: fr
      ? "Mode femme et homme, livraison gratuite et paiement à la livraison au Maroc."
      : en
        ? "Women's and men's fashion, free delivery and cash on delivery in Morocco."
        : "ملابس نسائية ورجالية، توصيل مجاني والدفع عند الاستلام في المغرب.",
  }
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
