import { Text } from "@modules/common/components/ui"
import { getLocale } from "@lib/data/locale-actions"
import { getProductPrice } from "@lib/util/get-product-price"
import { isVariantInStock } from "@lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ProductCardActions from "../product-card-actions"
import QuickView from "../quick-view"
import { toQuickViewProduct } from "@lib/util/quick-view-product"
import Reveal from "@modules/common/components/reveal"
import Thumbnail from "../thumbnail"
import PreviewPrice from "./price"
import { isFreeShippingProduct, whatsappLink } from "@lib/cod"
import { t } from "@lib/i18n"
import CardExtras from "@modules/common/components/card-extras"
import { cs } from "@lib/client-store"

export default async function ProductPreview({
  product,
  isFeatured,
  region: _region,
  variant,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
  variant?: "related"
}) {
  const locale = await getLocale()
  const { cheapestPrice } = getProductPrice({ product, locale })
  // Default variant on cards: first in-stock size/colour.
  const defaultVariant =
    product.variants?.find(isVariantInStock) ?? product.variants?.[0]

  const strings = t(locale)
  const snapshot = {
    handle: product.handle,
    title: product.title,
    thumbnail: product.thumbnail,
    price: cheapestPrice?.calculated_price ?? "",
  }
  // Real remaining stock across variants (managed inventory only).
  const stockLeft = (product.variants ?? [])
    .filter((v) => v.manage_inventory && !v.allow_backorder)
    .reduce((sum, v) => sum + Math.max(0, v.inventory_quantity ?? 0), 0)
  const lowStock = stockLeft > 0 && stockLeft <= 5 ? stockLeft : 0

  if (variant === "related") {
    return (
      <Reveal
        className="cj-card group relative flex h-full flex-col rounded-2xl border border-[#30303a] bg-[#1a1a20] p-2"
        data-testid="related-product-card"
      >
        <LocalizedClientLink href={`/products/${product.handle}`} className="relative block">
          <Thumbnail
            thumbnail={product.thumbnail}
            images={product.images}
            alt={product.title}
            size="full"
            isFeatured={isFeatured}
          />
          <CardExtras item={snapshot} currentLocale={locale} />
          <span className="cj-badge absolute top-2 start-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-[#f2f2f2]">
            {isFreeShippingProduct(product)
              ? strings.freeShippingIncluded
              : strings.codBadge}
          </span>
        </LocalizedClientLink>
        {lowStock > 0 && (
          <span className="mt-2 inline-block w-fit rounded-full bg-[#ff4d6d] px-2 py-0.5 text-[11px] font-black text-white">
            {cs(locale).lowStock.replace("{n}", String(lowStock))}
          </span>
        )}
        <LocalizedClientLink href={`/products/${product.handle}`}>
          <Text
            className="mt-2 text-sm leading-snug text-[#f2f2f2] line-clamp-2 min-h-10"
            data-testid="product-title"
          >
            {product.title}
          </Text>
        </LocalizedClientLink>
        <div className="mt-1 flex items-center gap-x-2 font-extrabold text-[#ccff00]">
          {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
        </div>
        <a
          href={whatsappLink(
            strings.whatsappProductMsg
              .replace("{title}", product.title)
              .replace("{price}", cheapestPrice?.calculated_price ?? "")
          )}
          target="_blank"
          rel="noreferrer"
          className="cj-btn cj-btn-wa mt-2 flex h-9 items-center justify-center rounded-md bg-[#ccff00] text-sm font-black text-black"
        >
          {strings.whatsappOrder}
        </a>
        <ProductCardActions
          variantId={defaultVariant?.id}
          inStock={isVariantInStock(defaultVariant)}
          currentLocale={locale}
        />
        <QuickView
          product={toQuickViewProduct(
            product,
            cheapestPrice?.calculated_price ?? "",
            isVariantInStock
          )}
          currentLocale={locale}
        />
        <LocalizedClientLink
          href={`/products/${product.handle}`}
          className="cj-btn mt-1.5 flex h-8 items-center justify-center rounded-md border border-[#30303a] text-xs font-semibold text-[#c9c9d1] hover:border-[#ccff00] hover:text-[#ccff00]"
        >
          {strings.productDetails}
        </LocalizedClientLink>
      </Reveal>
    )
  }

  return (
    <Reveal className="cj-card group relative h-full rounded-2xl border border-transparent p-2" data-testid="product-wrapper">
      <CardExtras item={snapshot} currentLocale={locale} />
      <LocalizedClientLink href={`/products/${product.handle}`}>
        <Thumbnail
          thumbnail={product.thumbnail}
          images={product.images}
          alt={product.title}
          size="full"
          isFeatured={isFeatured}
        />
        <div className="flex txt-compact-small mt-2 justify-between gap-x-2">
          <Text className="text-ui-fg-subtle text-sm leading-snug line-clamp-2" data-testid="product-title">
            {product.title}
          </Text>
          <div className="flex items-center gap-x-2">
            {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
          </div>
        </div>
      </LocalizedClientLink>
      {isFreeShippingProduct(product) && (
        <span className="cj-badge inline-block mt-1 rounded-full bg-[#ccff00] text-black text-[11px] font-semibold px-2 py-0.5">
          {t(locale).freeShippingIncluded}
        </span>
      )}
      {lowStock > 0 && (
        <span className="ms-1 inline-block rounded-full bg-[#ff4d6d] px-2 py-0.5 text-[11px] font-black text-white">
          {cs(locale).lowStock.replace("{n}", String(lowStock))}
        </span>
      )}
      <ProductCardActions
        variantId={defaultVariant?.id}
        inStock={isVariantInStock(defaultVariant)}
        currentLocale={locale}
      />
      <QuickView
        product={toQuickViewProduct(
          product,
          cheapestPrice?.calculated_price ?? "",
          isVariantInStock
        )}
        currentLocale={locale}
      />
    </Reveal>
  )
}
