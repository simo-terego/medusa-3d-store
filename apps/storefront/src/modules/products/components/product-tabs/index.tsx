"use client"

import { useState } from "react"
import { HttpTypes } from "@medusajs/types"
import { t } from "@lib/i18n"
import { isFreeShippingProduct } from "@lib/cod"

type ProductTabsProps = {
  product: HttpTypes.StoreProduct
  locale?: string
}

/**
 * jemlaenligne-style tabs: Description / Informations complémentaires /
 * Questions Fréquentes (FAQ) — real content, pure ar/fr/en.
 */
const ProductTabs = ({ product, locale }: ProductTabsProps) => {
  const strings = t(locale)
  const [active, setActive] = useState(0)
  const tabs = [
    strings.descriptionTab,
    strings.additionalInfoTab,
    strings.faqTab,
  ]

  const sku = product.variants?.[0]?.sku
  const category = (product as any).categories?.[0]?.name
  const rows: [string, string][] = [
    [strings.skuLabel, sku ?? ""],
    [strings.categories, category ?? ""],
    [strings.collections, product.collection?.title ?? ""],
    [strings.material, product.material ?? ""],
    [strings.origin, product.origin_country ?? ""],
    [strings.type, product.type?.value ?? ""],
    [strings.weight, product.weight ? `${product.weight} g` : ""],
    [
      strings.dimensions,
      product.length && product.width && product.height
        ? `${product.length} × ${product.width} × ${product.height}`
        : "",
    ],
    [
      strings.shipping,
      isFreeShippingProduct(product)
        ? strings.freeShippingIncluded
        : strings.trustFree,
    ],
    [strings.cod, strings.codDeliveryNote],
  ].filter(([, v]) => v) as [string, string][]

  const faqs: [string, string][] = [
    [strings.faq1q, strings.faq1a],
    [strings.faq2q, strings.faq2a],
    [strings.faq3q, strings.faq3a],
    [strings.sizeGuide, strings.sizeGuideText],
    [strings.exchanges, strings.exchangesText],
    [strings.returns, strings.returnsText],
  ]

  return (
    <section className="mt-12 border-t border-[#30303a]" data-testid="product-tabs">
      <div
        role="tablist"
        className="flex flex-wrap justify-center gap-x-10 gap-y-2 bg-[#1a1a20] px-4"
      >
        {tabs.map((label, i) => (
          <button
            key={label}
            role="tab"
            aria-selected={active === i}
            onClick={() => setActive(i)}
            className={
              "py-4 text-[15px] transition-colors border-b-2 " +
              (active === i
                ? "text-[#f2f2f2] font-bold border-[#ccff00]"
                : "text-[#a7a7b3] border-transparent hover:text-[#f2f2f2]")
            }
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-3xl py-8 text-[15px] leading-relaxed text-[#c9c9d1]">
        {active === 0 && (
          <div className="whitespace-pre-line" data-testid="tab-description">
            {product.description || product.title}
          </div>
        )}
        {active === 1 && (
          <dl data-testid="tab-additional-info">
            {rows.map(([k, v]) => (
              <div
                key={k}
                className="grid grid-cols-[160px_1fr] gap-4 border-b border-[#30303a] py-3"
              >
                <dt className="font-bold text-[#f2f2f2]">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {active === 2 && (
          <div className="flex flex-col gap-5" data-testid="tab-faq">
            {faqs.map(([q, a]) => (
              <div key={q}>
                <h3 className="font-bold text-[#f2f2f2]">{q}</h3>
                <p className="mt-1">{a}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default ProductTabs
