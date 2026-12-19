import { Text } from "@modules/common/components/ui"
import { VariantPrice } from "types/global"

export default async function PreviewPrice({ price }: { price: VariantPrice }) {
  if (!price) {
    return null
  }

  return (
    <>
      {price.price_type === "sale" && (
        <Text
          className="line-through text-[#a7a7b3] text-sm"
          data-testid="original-price"
        >
          {price.original_price}
        </Text>
      )}
      <Text
className="font-extrabold text-[#ccff00]"
        data-testid="price"
      >
        {price.calculated_price}
      </Text>
    </>
  )
}
