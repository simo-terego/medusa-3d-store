"use client"

import { Heading, Text } from "@modules/common/components/ui"

import InteractiveLink from "@modules/common/components/interactive-link"
import { useLocaleStrings } from "@lib/hooks/use-locale-strings"

const EmptyCartMessage = () => {
  const strings = useLocaleStrings()
  return (
    <div className="py-48 px-2 flex flex-col justify-center items-start" data-testid="empty-cart-message">
      <Heading
        level="h1"
        className="flex flex-row text-3xl-regular gap-x-2 items-baseline"
      >
        {strings.cart}
      </Heading>
      <Text className="text-base-regular mt-4 mb-6 max-w-[32rem]">
        {strings.emptyCartText}
      </Text>
      <div>
        <InteractiveLink href="/store">{strings.exploreProducts}</InteractiveLink>
      </div>
    </div>
  )
}

export default EmptyCartMessage
