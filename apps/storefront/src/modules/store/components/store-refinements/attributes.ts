import { PRODUCT_INDEX_NAME, priceAttribute } from "@lib/search-client"
import { t } from "@lib/i18n"

export const OPTION_VALUES_ATTRIBUTE = "option_values"
export const CATEGORY_ATTRIBUTE = "category"
// The index calls the product's tags "labels".
export const LABELS_ATTRIBUTE = "labels"

export const getSortOptions = (currencyCode: string, locale?: string | null) => {
  const minPrice = priceAttribute("min_price", currencyCode)
  const strings = t(locale)

  return [
    { value: PRODUCT_INDEX_NAME, label: strings.sortRelevance },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/created_at:desc`,
      label: strings.sortLatest,
    },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/${minPrice}:asc`,
      label: strings.sortPriceAsc,
    },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/${minPrice}:desc`,
      label: strings.sortPriceDesc,
    },
    { value: `${PRODUCT_INDEX_NAME}/sort/title:asc`, label: strings.sortTitleAsc },
    { value: `${PRODUCT_INDEX_NAME}/sort/title:desc`, label: strings.sortTitleDesc },
  ]
}
