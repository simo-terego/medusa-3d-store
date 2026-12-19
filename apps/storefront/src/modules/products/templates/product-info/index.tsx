import { HttpTypes } from "@medusajs/types"
import { Heading } from "@modules/common/components/ui"

type ProductInfoProps = {
  product: HttpTypes.StoreProduct
}

/** Title block (jemlaenligne order: title, then price + short
 *  description live in ProductActions right below). */
const ProductInfo = async ({ product }: ProductInfoProps) => {
  return (
    <div id="product-info">
      <Heading
        level="h1"
        className="text-3xl small:text-4xl font-extrabold leading-tight text-[#f2f2f2]"
        data-testid="product-title"
      >
        {product.title}
      </Heading>
    </div>
  )
}

export default ProductInfo
