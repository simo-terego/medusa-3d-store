import { Metadata } from "next"

import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import InteractiveLink from "@modules/common/components/interactive-link"

export async function generateMetadata(): Promise<Metadata> {
  const strings = t(await getLocale())
  return { title: "404", description: strings.notFoundTitle }
}

export default async function NotFound() {
  const strings = t(await getLocale())
  return (
    <div className="flex flex-col gap-4 items-center justify-center min-h-[calc(100vh-64px)]">
      <h1 className="text-2xl-semi text-ui-fg-base">{strings.notFoundTitle}</h1>
      <p className="text-small-regular text-ui-fg-base">{strings.notFoundText}</p>
      <InteractiveLink href="/">{strings.goHome}</InteractiveLink>
    </div>
  )
}
