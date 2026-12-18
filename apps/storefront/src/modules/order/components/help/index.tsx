import { Heading } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import React from "react"
import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"

const Help = async () => {
  const strings = t(await getLocale())
  return (
    <div className="mt-6">
      <Heading className="text-base-semi">{strings.needHelp}</Heading>
      <div className="text-base-regular my-2">
        <ul className="gap-y-2 flex flex-col">
          <li>
            <LocalizedClientLink href="/contact">{strings.contactInfo}</LocalizedClientLink>
          </li>
          <li>
            <LocalizedClientLink href="/contact">
              {strings.returnsExchanges}
            </LocalizedClientLink>
          </li>
        </ul>
      </div>
    </div>
  )
}

export default Help
