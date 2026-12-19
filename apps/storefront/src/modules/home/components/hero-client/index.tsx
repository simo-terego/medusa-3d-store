"use client"

import { useState } from "react"
import { Button, Heading } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import HeroVisual from "@modules/home/components/hero-visual"

export type HeroSlide = {
  name: string
  tagline: string
  sub: string
  price: string
  cta: string
  img: string
  href: string
  w: number
}

/**
 * LAMSA hero (Simo 2026-12-19): 10 clean-cutout products, the server
 * picks a random one per refresh; headline, text, price and CTA follow
 * the shown product. Dots switch manually.
 */
export default function HeroClient({
  slides,
  initial,
  badge,
  seeAll,
  featured,
  chips,
  stats,
  dragHint,
}: {
  slides: HeroSlide[]
  initial: number
  badge: string
  seeAll: string
  featured: string
  chips: string[]
  stats: { value: number; suffix: string; label: string }[]
  dragHint: string
}) {
  const [active, setActive] = useState(initial)
  const slide = slides[active]

  return (
    <div className="content-container grid small:grid-cols-[1.05fr_0.95fr] gap-6 small:gap-8 items-center py-10 small:py-14 relative">
      <div className="flex flex-col gap-6">
        <span className="w-fit rounded-full border border-[#ccff00]/50 bg-[#ccff00]/10 px-4 py-1 text-sm font-bold text-[#ccff00]">
          {badge}
        </span>
        <Heading
          level="h1"
          className="text-5xl small:text-6xl leading-[1.12] font-black text-[#f2f2f2]"
        >
          <span key={slide.name} className="cj-hero-fade block">
            {slide.name}
          </span>
          <span key={slide.tagline} className="cj-grad-text cj-hero-fade block">
            {slide.tagline}
          </span>
        </Heading>
        <Heading
          level="h2"
          className="text-xl small:text-2xl leading-9 max-w-xl text-ui-fg-subtle font-normal"
        >
          <span key={slide.sub} className="cj-hero-fade block">
            {slide.sub}
          </span>
        </Heading>
        <div className="flex flex-wrap gap-3">
          <LocalizedClientLink href={slide.href}>
            <Button variant="primary" className="cj-btn">
              {slide.cta}
            </Button>
          </LocalizedClientLink>
          <LocalizedClientLink href="/store">
            <Button variant="secondary" className="cj-btn">
              {seeAll}
            </Button>
          </LocalizedClientLink>
        </div>
      </div>

      <HeroVisual
        featured={featured}
        products={slides}
        active={active}
        onSelect={setActive}
        chips={chips}
        stats={stats}
        dragHint={dragHint}
      />
    </div>
  )
}
