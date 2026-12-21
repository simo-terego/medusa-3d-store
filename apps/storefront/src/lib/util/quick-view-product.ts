import { isFreeShippingProduct } from "@lib/cod"
import type { QuickViewProduct } from "@modules/products/components/quick-view"

export const toQuickViewProduct = (
  product: any,
  priceLabel: string,
  isVariantInStock: (v: any) => boolean
): QuickViewProduct => ({
  title: product.title,
  handle: product.handle,
  priceLabel,
  freeShipping: isFreeShippingProduct(product),
  images: [
    product.thumbnail,
    ...(product.images?.map((i: any) => i.url) ?? []),
  ].filter((u: any, i: number, a: any[]) => !!u && a.indexOf(u) === i),
  variants: (product.variants ?? []).map((v: any) => ({
    id: v.id,
    title: v.title ?? "",
    inStock: isVariantInStock(v),
  })),
})
