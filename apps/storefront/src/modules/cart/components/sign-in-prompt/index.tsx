"use client"

import { Button, Heading, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useLocaleStrings } from "@lib/hooks/use-locale-strings"

const SignInPrompt = () => {
  const strings = useLocaleStrings()
  return (
    <div className="bg-[#141414] flex items-center justify-between">
      <div>
        <Heading level="h2" className="txt-xlarge">
          {strings.alreadyAccount}
        </Heading>
        <Text className="txt-medium text-ui-fg-subtle mt-2">
          {strings.signInBetter}
        </Text>
      </div>
      <div>
        <LocalizedClientLink href="/account">
          <Button variant="secondary" className="h-10" data-testid="sign-in-button">
            {strings.signIn}
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default SignInPrompt
