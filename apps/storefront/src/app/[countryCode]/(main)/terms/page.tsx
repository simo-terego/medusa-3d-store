import { Metadata } from "next"

import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import { STORE_NAME } from "@lib/util/site"
import { PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  const strings = t(await getLocale())
  return {
    title: `${strings.terms} | ${STORE_NAME}`,
    description: strings.termsBody1,
  }
}

export default async function Page() {
  const strings = t(await getLocale())
  return (
    <PolicyPage title={strings.terms}>
      <p>{strings.termsBody1}</p>
      <p>{strings.termsBody2}</p>
      <p>{strings.termsBody3}</p>
    </PolicyPage>
  )
}
