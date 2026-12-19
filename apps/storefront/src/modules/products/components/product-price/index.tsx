import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"

export default function ProductPrice({
  product,
  variant,
  locale,
}: {
  product: HttpTypes.StoreProduct
  variant?: HttpTypes.StoreProductVariant
  locale?: string | null
}) {
  const { cheapestPrice, variantPrice } = getProductPrice({
    product,
    variantId: variant?.id,
    locale,
  })

  const selectedPrice = variant ? variantPrice : cheapestPrice

  if (!selectedPrice) {
    return <div className="block w-32 h-9 bg-[#22222a] animate-pulse" />
  }

  const onSale =
    selectedPrice.price_type === "sale" &&
    selectedPrice.original_price_number > selectedPrice.calculated_price_number

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {onSale && (
        <span
          className="line-through text-lg text-[#a7a7b3]"
          data-testid="original-product-price"
          data-value={selectedPrice.original_price_number}
        >
          {selectedPrice.original_price}
        </span>
      )}
      <span className="text-2xl font-extrabold text-[#f2f2f2]">
        {!variant &&
          (locale?.startsWith("fr")
            ? "À partir de "
            : locale?.startsWith("en")
              ? "From "
              : "ابتداءً من ")}
        <span
          data-testid="product-price"
          data-value={selectedPrice.calculated_price_number}
        >
          {selectedPrice.calculated_price}
        </span>
      </span>
      {onSale && (
        <span className="rounded-full bg-[#ccff00] px-2 py-0.5 text-xs font-black text-black">
          -{selectedPrice.percentage_diff}%
        </span>
      )}
    </div>
  )
}
