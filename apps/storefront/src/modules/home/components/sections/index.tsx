import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export async function TrustStrip() {
  const s = t(await getLocale())
  const items = [
    ["💵", s.trustCod, s.trustCodText],
    ["🚚", s.trustFree, s.trustFreeText],
    ["📞", s.trustCall, s.trustCallText],
    ["🔄", s.trustExchange, s.trustExchangeText],
  ]
  return (
    <div className="content-container py-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map(([icon, title, text]) => (
          <div key={title} className="rounded-2xl border border-[#30303a] bg-[#1a1a20] p-4 transition-transform hover:-translate-y-0.5">
            <div className="text-2xl">{icon}</div>
            <div className="mt-2 font-bold text-[#f2f2f2]">{title}</div>
            <div className="text-sm text-[#a7a7b3]">{text}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export async function CategoryChips() {
  const s = t(await getLocale())
  const cats = [["🌙", s.catShoes], ["🧥", s.catTrench], ["👚", s.catClothes], ["👗", s.catWatch], ["👔", s.catChemises]]
  return (
    <div className="content-container sticky top-[76px] z-40 bg-[#121216]/90 py-2.5 backdrop-blur">
      <h2 className="text-lg font-black text-[#f2f2f2] mb-2">{s.shopByCat}</h2>
      <div className="flex flex-wrap gap-2">
        {cats.map(([icon, name]) => (
          <LocalizedClientLink key={name} href="/store" className="rounded-full border border-[#30303a] bg-[#1a1a20] px-4 py-1.5 text-sm font-bold text-[#f2f2f2] transition-colors hover:border-[#ccff00] hover:text-[#ccff00]">
            {icon} {name}
          </LocalizedClientLink>
        ))}
      </div>
    </div>
  )
}

export async function PromoBanner() {
  const s = t(await getLocale())
  return (
    <div className="content-container py-8">
      <div className="rounded-3xl bg-[#ccff00] p-6 small:p-10 flex flex-col small:flex-row items-start small:items-center justify-between gap-4">
        <div>
          <div className="text-2xl small:text-3xl font-black text-black">{s.promoTitle}</div>
          <div className="text-black/70 font-medium mt-1">{s.promoText}</div>
        </div>
        <LocalizedClientLink href="/store" className="rounded-full bg-black px-6 py-3 font-black text-[#ccff00] hover:scale-105 transition-transform">
          {s.shopNow} ←
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export async function TestimonialsFaq() {
  const s = t(await getLocale())
  const testis = [[s.testi1, s.testi1n], [s.testi2, s.testi2n], [s.testi3, s.testi3n]]
  const faqs = [[s.faq1q, s.faq1a], [s.faq2q, s.faq2a], [s.faq3q, s.faq3a]]
  return (
    <div className="content-container py-10 grid small:grid-cols-2 gap-10">
      <div>
        <h2 className="text-2xl font-black text-[#f2f2f2] mb-4">{s.testiTitle}</h2>
        <div className="flex flex-col gap-3">
          {testis.map(([text, name]) => (
            <figure key={name} className="rounded-2xl border border-[#30303a] bg-[#1a1a20] p-4">
              <div className="text-[#ccff00]">★★★★★</div>
              <blockquote className="text-[#f2f2f2] mt-1">{text}</blockquote>
              <figcaption className="text-sm text-[#a7a7b3] mt-2">{name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div>
        <h2 className="text-2xl font-black text-[#f2f2f2] mb-4">{s.faqTitle}</h2>
        <div className="flex flex-col gap-3">
          {faqs.map(([q, a]) => (
            <details key={q} className="rounded-2xl border border-[#30303a] bg-[#1a1a20] p-4 group">
              <summary className="cursor-pointer font-bold text-[#f2f2f2] list-none flex justify-between">{q}<span className="text-[#ccff00] group-open:rotate-45 transition-transform">+</span></summary>
              <p className="text-[#a7a7b3] mt-2">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  )
}
