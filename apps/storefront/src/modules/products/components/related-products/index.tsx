import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"
import { HttpTypes } from "@medusajs/types"
import Product from "../product-preview"

type RelatedProductsProps = {
  product: HttpTypes.StoreProduct
  countryCode: string
}

/** Produits connexes: same category first, then collection/tags.
 *  Real products with photos only. */
export default async function RelatedProducts({
  product,
  countryCode,
}: RelatedProductsProps) {
  const [region, locale] = await Promise.all([
    getRegion(countryCode),
    getLocale(),
  ])
  if (!region) {
    return null
  }
  const strings = t(locale)

  const categoryId = (product as any).categories?.[0]?.id
  const queryParams: HttpTypes.StoreProductListParams = {
    limit: 24,
    is_giftcard: false,
  }
  if (region?.id) {
    queryParams.region_id = region.id
  }
  if (categoryId) {
    ;(queryParams as any).category_id = [categoryId]
  } else if (product.collection_id) {
    queryParams.collection_id = [product.collection_id]
  } else if (product.tags?.length) {
    queryParams.tag_id = product.tags
      .map((tg) => tg.id)
      .filter(Boolean) as string[]
  }

  let products = await listProducts({ queryParams, countryCode }).then(
    ({ response }) =>
      response.products.filter(
        (p) => p.id !== product.id && (p.thumbnail || p.images?.length)
      )
  )
  // Same-category pool too small: top up from the collection.
  if (products.length < 4 && product.collection_id && categoryId) {
    const more = await listProducts({
      queryParams: {
        limit: 24,
        is_giftcard: false,
        region_id: region.id,
        collection_id: [product.collection_id],
      },
      countryCode,
    }).then(({ response }) => response.products)
    const seen = new Set(products.map((p) => p.id))
    products = [
      ...products,
      ...more.filter(
        (p) =>
          p.id !== product.id &&
          !seen.has(p.id) &&
          (p.thumbnail || p.images?.length)
      ),
    ]
  }
  products = products.slice(0, 12)

  if (!products.length) {
    return null
  }

  return (
    <div>
      <h2 className="text-2xl small:text-3xl font-extrabold text-[#f2f2f2]">
        {strings.relatedTitle}
      </h2>
      <div className="mt-2 h-1 w-14 rounded bg-[#ccff00]" />
      <ul className="mt-8 grid grid-cols-2 xsmall:grid-cols-3 small:grid-cols-4 gap-x-3 gap-y-6 small:gap-x-4 small:gap-y-8">
        {products.map((p) => (
          <li key={p.id}>
            <Product region={region} product={p} variant="related" />
          </li>
        ))}
      </ul>
    </div>
  )
}
