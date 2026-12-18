import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import { Button, Heading } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const Hero = async () => {
  const strings = t(await getLocale())

  return (
    <div className="h-[75vh] w-full border-b border-ui-border-base relative bg-ui-bg-subtle">
      <div className="absolute inset-0 z-10 flex flex-col justify-center items-center text-center small:p-32 gap-6 px-6">
        <span>
          <Heading
            level="h1"
            className="text-3xl leading-10 text-ui-fg-base font-normal"
          >
            {strings.heroTitle}
          </Heading>
          <Heading
            level="h2"
            className="text-3xl leading-10 text-ui-fg-subtle font-normal"
          >
            {strings.heroSubtitle}
          </Heading>
        </span>
        <LocalizedClientLink href="/store">
          <Button variant="secondary">{strings.shopNow}</Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default Hero
