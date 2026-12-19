import { HttpTypes } from "@medusajs/types"
import { Heading } from "@modules/common/components/ui"
import LiveViewers from "@modules/products/components/live-viewers"
import { getLocale } from "@lib/data/locale-actions"

type ProductInfoProps = {
  product: HttpTypes.StoreProduct
}

/** Title block (jemlaenligne order: title, then price + short
 *  description live in ProductActions right below). */
const ProductInfo = async ({ product }: ProductInfoProps) => {
  const locale = await getLocale()
  return (
    <div id="product-info">
      <Heading
        level="h1"
        className="text-3xl small:text-4xl font-extrabold leading-tight text-[#f2f2f2]"
        data-testid="product-title"
      >
        {product.title}
      </Heading>
      <LiveViewers
        productId={product.id}
        title={product.title}
        handle={product.handle || ""}
        thumbnail={product.thumbnail}
        currentLocale={locale}
      />
    </div>
  )
}

export default ProductInfo
