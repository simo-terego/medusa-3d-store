import { Text } from "@modules/common/components/ui"
import { getLocale } from "@lib/data/locale-actions"
import { getProductPrice } from "@lib/util/get-product-price"
import { isVariantInStock } from "@lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ProductCardActions from "../product-card-actions"
import Thumbnail from "../thumbnail"
import PreviewPrice from "./price"
import { isFreeShippingProduct } from "@lib/cod"
import { t } from "@lib/i18n"

export default async function ProductPreview({
  product,
  isFeatured,
  region: _region,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}) {
  const locale = await getLocale()
  const { cheapestPrice } = getProductPrice({ product, locale })
  // Default variant on cards: first in-stock size/colour.
  const defaultVariant =
    product.variants?.find(isVariantInStock) ?? product.variants?.[0]

  return (
    <div className="group" data-testid="product-wrapper">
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
        <span className="inline-block mt-1 rounded-full bg-[#ccff00] text-black text-[11px] font-semibold px-2 py-0.5">
          {t(locale).freeShippingIncluded}
        </span>
      )}
      <ProductCardActions
        variantId={defaultVariant?.id}
        inStock={isVariantInStock(defaultVariant)}
        currentLocale={locale}
      />
    </div>
  )
}
