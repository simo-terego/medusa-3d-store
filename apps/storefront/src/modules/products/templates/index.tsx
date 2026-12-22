import React, { Suspense } from "react"

import VariantImageGallery from "@modules/products/components/image-gallery/variant-image-gallery"
import ProductActions from "@modules/products/components/product-actions"
import StickyOrderBar from "@modules/products/components/sticky-order-bar"
import { getProductPrice } from "@lib/util/get-product-price"
import { isVariantInStock } from "@lib/util/inventory"
import { whatsappLink } from "@lib/cod"
import ProductTabs from "@modules/products/components/product-tabs"
import RelatedProducts from "@modules/products/components/related-products"
import ProductInfo from "@modules/products/templates/product-info"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { notFound } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import { RecordRecent } from "@modules/home/components/creative/client"
import LpForm from "@modules/lp/lp-form"
import { isFreeShippingProduct } from "@lib/cod"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
}

/**
 * Product page arranged like jemlaenligne (Simo, 2026-12-19):
 * breadcrumb, thumbnails + main image on one side, title / price /
 * short description / options / quantity / cart + buy + WhatsApp /
 * share on the other, then Description / Additional information / FAQ
 * tabs and a related-products grid. Arabic is the default language;
 * French and English stay pure.
 */
const ProductTemplate: React.FC<ProductTemplateProps> = async ({
  product,
  region,
  countryCode,
}) => {
  const locale = await getLocale()
  const strings = t(locale)
  if (!product || !product.id) {
    return notFound()
  }

  const category = (product as any).categories?.[0]
  const { cheapestPrice } = getProductPrice({ product, locale })
  const defaultVariant =
    product.variants?.find(isVariantInStock) ?? product.variants?.[0]
  const formVariants = (product.variants || [])
    .map((v: any) => ({
      id: v.id,
      title:
        (v.options || []).map((o: any) => o.value).filter(Boolean).join(" / ") ||
        v.title ||
        "",
      price: Number(v.calculated_price?.calculated_amount || 0),
      available: isVariantInStock(v),
    }))
    .filter((v) => v.price > 0)
  const formLocale = locale.startsWith("fr") ? "fr" : locale.startsWith("en") ? "en" : "ar" 

  return (
    <>
      <RecordRecent
        item={{
          handle: product.handle,
          title: product.title,
          thumbnail: product.thumbnail,
          price: cheapestPrice?.calculated_price ?? "",
        }}
      />
      <div className="content-container py-4" data-testid="product-container">
        <nav
          aria-label="breadcrumb"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#a7a7b3] mb-6"
        >
          <LocalizedClientLink href="/" className="hover:text-[#ccff00]">
            {strings.home}
          </LocalizedClientLink>
          <span aria-hidden="true" className="rtl:rotate-180 inline-block">
            ›
          </span>
          {category?.handle ? (
            <>
              <LocalizedClientLink
                href={`/categories/${category.handle}`}
                className="hover:text-[#ccff00]"
              >
                {category.name}
              </LocalizedClientLink>
              <span aria-hidden="true" className="rtl:rotate-180 inline-block">
                ›
              </span>
            </>
          ) : product.collection ? (
            <>
              <LocalizedClientLink
                href={`/collections/${product.collection.handle}`}
                className="hover:text-[#ccff00]"
              >
                {product.collection.title}
              </LocalizedClientLink>
              <span aria-hidden="true" className="rtl:rotate-180 inline-block">
                ›
              </span>
            </>
          ) : null}
          <span className="text-[#f2f2f2]">{product.title}</span>
        </nav>

        <div className="grid grid-cols-1 small:grid-cols-2 gap-x-10 gap-y-8 items-start">
          <div className="min-w-0 small:sticky small:top-32">
            <VariantImageGallery product={product} currentLocale={locale} />
          </div>
          <div className="flex flex-col gap-y-5 min-w-0">
            <ProductInfo product={product} />
            <ProductActions
              product={product}
              region={region}
              currentLocale={locale}
            />
            {formVariants.length > 0 && (
              <section
                aria-label={formLocale === "fr" ? "Commande directe" : "طلب مباشر"}
                className="rounded-3xl border border-[#30303a] bg-[#1a1a20] p-4 small:p-5"
              >
                <LpForm
                  embedded
                  variants={formVariants}
                  countryCode={countryCode}
                  freeShipping={isFreeShippingProduct(product)}
                  initialLocale={formLocale}
                  handle={product.handle}
                />
              </section>
            )}
          </div>
        </div>

        <ProductTabs product={product} locale={locale} />
      </div>

      <div
        className="content-container my-10 small:my-16"
        data-testid="related-products-container"
      >
        <Suspense fallback={<SkeletonRelatedProducts />}>
          <RelatedProducts product={product} countryCode={countryCode} />
        </Suspense>
      </div>
      {/* Spacer so the sticky mobile bar never covers the footer */}
      <div className="h-20 small:hidden" aria-hidden="true" />
      <StickyOrderBar
        variantId={defaultVariant?.id}
        inStock={isVariantInStock(defaultVariant)}
        priceLabel={cheapestPrice?.calculated_price ?? ""}
        whatsappHref={whatsappLink(
          strings.whatsappProductMsg
            .replace("{title}", product.title)
            .replace("{price}", cheapestPrice?.calculated_price ?? "")
        )}
        currentLocale={locale}
      />
    </>
  )
}

export default ProductTemplate
