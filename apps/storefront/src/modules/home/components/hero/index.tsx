import { getLocale } from "@lib/data/locale-actions"
import { isEnglish, isFrench, t } from "@lib/i18n"
import { HERO_PRODUCTS } from "@lib/hero-products"
import HeroClient from "@modules/home/components/hero-client"

/**
 * LAMSA rail hero (Simo 2026-12-19): 10 women's products with clean
 * eraser cutouts hanging on a rail, random start per refresh
 * (homepage is force-dynamic), auto-rotating, in ar/fr/en.
 */
const Hero = async () => {
  const locale = await getLocale()
  const strings = t(locale)
  const lang = isFrench(locale) ? "fr" : isEnglish(locale) ? "en" : "ar"
  const marquee = [
    strings.trustCod,
    strings.trustFree,
    strings.trustCall,
    strings.trustExchange,
    strings.heroBadge,
  ]
  const slides = HERO_PRODUCTS.map((p) => ({
    name: p.name[lang],
    tagline: p.tagline[lang],
    sub: p.sub[lang],
    price: lang === "ar" ? `${p.price} د.م.` : lang === "fr" ? `${p.price} DH` : `${p.price} MAD`,
    cta:
      lang === "ar"
        ? `اطلب دابا — ${p.price} د.م.`
        : lang === "fr"
          ? `Commander — ${p.price} DH`
          : `Order now — ${p.price} MAD`,
    img: p.img,
    href: `/products/${p.handle}`,
    w: p.w,
  }))
  const initial = Math.floor(Math.random() * slides.length)

  return (
    <div className="w-full border-b border-ui-border-base relative bg-[#121216] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 start-1/3 h-96 w-96 rounded-full bg-[#ccff00]/10 blur-3xl"
      />
      <HeroClient
        slides={slides}
        initial={initial}
        badge={strings.heroBadge}
        seeAll={strings.heroCta3d}
        featured={strings.heroFeatured}
        chips={[strings.trustFree, strings.trustCod, strings.trustExchange]}
        stats={[
          { value: 101, suffix: "+", label: strings.statProducts },
          { value: 0, suffix: "", label: strings.statDelivery },
          { value: 48, suffix: "", label: strings.statHours },
        ]}
        dragHint={strings.dragHint}
        prevLabel={strings.railPrev}
        nextLabel={strings.railNext}
        newLabel={strings.railNew}
        viewLabel={strings.railView}
        hoverHint={strings.railHover}
      />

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
