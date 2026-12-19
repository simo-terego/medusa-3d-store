import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import { Button, Heading } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import HeroVisual from "@modules/home/components/hero-visual"

/**
 * LAMSA hero (Simo 2026-12-19): interactive 3D visual with parallax,
 * floating trust chips, animated counters and a marquee strip.
 */
const Hero = async () => {
  const locale = await getLocale()
  const strings = t(locale)
  const marquee = [
    strings.trustCod,
    strings.trustFree,
    strings.trustCall,
    strings.trustExchange,
    strings.heroBadge,
  ]

  return (
    <div className="w-full border-b border-ui-border-base relative bg-[#121216] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 start-1/3 h-96 w-96 rounded-full bg-[#ccff00]/10 blur-3xl"
      />
      <div className="content-container grid small:grid-cols-[1.05fr_0.95fr] gap-6 small:gap-8 items-center py-10 small:py-14 relative">
        <div className="flex flex-col gap-6">
          <span className="w-fit rounded-full border border-[#ccff00]/50 bg-[#ccff00]/10 px-4 py-1 text-sm font-bold text-[#ccff00]">
            {strings.heroBadge}
          </span>
          <Heading
            level="h1"
            className="text-5xl small:text-7xl leading-[1.08] font-black text-[#f2f2f2]"
          >
            {strings.heroTitle2}
            <span className="cj-grad-text block">{strings.heroTitle}</span>
          </Heading>
          <Heading
            level="h2"
            className="text-xl small:text-2xl leading-9 max-w-xl text-ui-fg-subtle font-normal"
          >
            {strings.heroSubtitle}
          </Heading>
          <div className="flex flex-wrap gap-3">
            <LocalizedClientLink href="/collections/stockdyali-women">
              <Button variant="primary" className="cj-btn">
                {strings.shopNow}
              </Button>
            </LocalizedClientLink>
            <LocalizedClientLink href="/store">
              <Button variant="secondary" className="cj-btn">
                👗 {strings.heroCta3d}
              </Button>
            </LocalizedClientLink>
          </div>
        </div>

        <HeroVisual
          featured={strings.heroFeatured}
          products={[
            { name: strings.heroProductName, price: strings.heroPrice, img: "/hero-trench-cutout.webp", href: "/products/stockdyali-10000199", w: 797 },
            { name: strings.heroProduct2Name, price: strings.heroPrice2, img: "/hero-alex-cutout.webp", href: "/products/stockdyali-10000192", w: 365 },
            { name: strings.heroProduct3Name, price: strings.heroPrice3, img: "/hero-queen-cutout.webp", href: "/products/stockdyali-10000186", w: 555 },
          ]}
          chips={[strings.trustFree, strings.trustCod, strings.trustExchange]}
          stats={[
            { value: 101, suffix: "+", label: strings.statProducts },
            { value: 0, suffix: "", label: strings.statDelivery },
            { value: 48, suffix: "", label: strings.statHours },
          ]}
          dragHint={strings.dragHint}
        />
      </div>

      <div className="cj-marquee" aria-hidden="true">
        <div className="cj-marquee-track">
          {[...marquee, ...marquee, ...marquee, ...marquee].map((item, i) => (
            <span key={i}>
              <b>✦</b> {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Hero
