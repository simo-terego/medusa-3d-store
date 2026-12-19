import { Metadata } from "next"

import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import { STORE_NAME } from "@lib/util/site"
import { PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  const strings = t(await getLocale())
  return {
    title: `${strings.shippingInfo} | ${STORE_NAME}`,
    description: strings.shippingBody1,
  }
}

export default async function Page() {
  const strings = t(await getLocale())
  return (
    <PolicyPage title={strings.shippingInfo}>
      <p>{strings.shippingBody1}</p>
      <p>{strings.shippingBody2}</p>
      <p>{strings.whatsappContact}</p>
    </PolicyPage>
  )
}
