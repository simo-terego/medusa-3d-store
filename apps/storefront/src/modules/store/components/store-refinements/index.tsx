"use client"

import { useSortBy } from "react-instantsearch"

import FilterRadioGroup from "@modules/common/components/filter-radio-group"
import { t } from "@lib/i18n"
import {
  CATEGORY_ATTRIBUTE,
  LABELS_ATTRIBUTE,
  getSortOptions,
} from "./attributes"
import CurrentRefinements from "./current-refinements"
import OnSaleToggle from "./on-sale-toggle"
import OptionRefinements from "./option-refinements"
import PriceRange from "./price-range"
import RefinementGroup from "./refinement-group"

const SortProducts = ({ currencyCode, locale }: { currencyCode: string; locale?: string | null }) => {
  const items = getSortOptions(currencyCode, locale)
  const { currentRefinement, refine } = useSortBy({ items })

  return (
    <FilterRadioGroup
      title={t(locale).sortBy}
      items={items}
      value={currentRefinement}
      handleChange={refine}
      data-testid="sort-by-container"
    />
  )
}

const StoreRefinements = ({ currencyCode, locale }: { currencyCode: string; locale?: string | null }) => {
  const strings = t(locale)
  return (
    <div className="flex flex-col gap-12 py-4 mb-8 small:px-0 pl-6 small:w-[250px] small:shrink-0 small:ml-[1.675rem]">
      <SortProducts currencyCode={currencyCode} locale={locale} />
      <CurrentRefinements currencyCode={currencyCode} locale={locale} />
      <OptionRefinements />
      <PriceRange currencyCode={currencyCode} locale={locale} />
      <OnSaleToggle currencyCode={currencyCode} locale={locale} />
      <RefinementGroup attribute={CATEGORY_ATTRIBUTE} title={strings.filterCategory} locale={locale} />
      <RefinementGroup attribute={LABELS_ATTRIBUTE} title={strings.filterLabels} locale={locale} />
    </div>
  )
}

export default StoreRefinements
