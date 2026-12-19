import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import { Button, Heading, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * Women-only hero (Simo 2026-12-19): women's fashion, free delivery
 * included in the price, cash on delivery. No men's/sneaker content.
 */
const Hero = async () => {
  const locale = await getLocale()
  const strings = t(locale)

  return (
    <div className="w-full border-b border-ui-border-base relative bg-[#121216]">
      <div className="content-container grid small:grid-cols-2 gap-10 items-center py-16 small:py-24">
        <div className="flex flex-col gap-6">
          <span className="w-fit rounded-full border border-[#ccff00]/50 bg-[#ccff00]/10 px-4 py-1 text-sm font-bold text-[#ccff00]">{strings.heroBadge}</span>
          <Heading level="h1" className="text-5xl small:text-6xl leading-tight font-black text-[#f2f2f2]">
            {strings.heroTitle2}
            <span className="block text-[#ccff00]">{strings.heroTitle}</span>
          </Heading>
          <Heading
            level="h2"
            className="text-3xl leading-10 text-ui-fg-subtle font-normal"
          >
            {strings.heroSubtitle}
          </Heading>
          <div>
            <div className="flex flex-wrap gap-3">
              <LocalizedClientLink href="/collections/stockdyali-women">
                <Button variant="primary">{strings.shopNow}</Button>
              </LocalizedClientLink>
              <LocalizedClientLink href="/store">
                <Button variant="secondary">👗 {strings.heroCta3d}</Button>
              </LocalizedClientLink>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#30303a] bg-[#1a1a20] p-6 shadow-[0_0_60px_rgba(204,255,0,0.15)] flex flex-col gap-4">
          <div>
            <Heading level="h2" className="text-2xl text-ui-fg-base">
              {strings.hero3dTitle}
            </Heading>
            <Text className="text-ui-fg-subtle mt-2">
              {strings.hero3dText}
            </Text>
          </div>
          <LocalizedClientLink href="/collections/stockdyali-women">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://drive.google.com/thumbnail?id=1RQUOOy-dzaCi2mSCrBUvBKzHe_aY5p9d&sz=w900"
              alt={strings.hero3dTitle}
              loading="lazy"
              className="w-full aspect-[4/3] object-cover object-top rounded-2xl"
            />
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/collections/stockdyali-women"
            className="text-ui-fg-interactive hover:underline text-small-regular"
          >
            {strings.viewProduct}
          </LocalizedClientLink>
        </div>
      </div>
    </div>
  )
}

export default Hero
