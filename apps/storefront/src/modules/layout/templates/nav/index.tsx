import { Suspense } from "react"

import { listLocales } from "@lib/data/locales"
import { listCategories } from "@lib/data/categories"
import { getLocale } from "@lib/data/locale-actions"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"
import LanguageToggle from "@modules/layout/components/language-toggle"
import { t } from "@lib/i18n"

const WOMEN_CAT = /نسائ|بيجامات|ترنش|أونسومبل|فساتين|قمصان|femme|women|pyjama|trench|robe|ensemble|chemise|dress|shirt|coat/i

export default async function Nav() {
  const [regions, locales, currentLocale, categories] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
    listCategories().catch(() => []),
  ])
  const topCategories = categories
    .filter((c) => !c.parent_category_id && WOMEN_CAT.test(`${c.name} ${c.handle}`))
    .slice(0, 4)

  const strings = t(currentLocale)

  return (
    <div className="sticky top-0 inset-x-0 z-50 group">
      {/* Top COD bar, like jemlaenligne */}
      <div className="bg-[#0c0c0f] border-b border-[#30303a] text-xs text-[#f2f2f2]">
        <div className="content-container flex items-center justify-between gap-4 py-1.5">
          <span className="hidden small:block text-[#a7a7b3]">DH · MAD</span>
          <p className="mx-auto small:mx-0 text-center">
            {strings.topCod}{" "}
            <LocalizedClientLink href="/store" className="underline font-semibold hover:text-[#ccff00]">
              {strings.topCodCta}
            </LocalizedClientLink>
          </p>
          <span className="hidden small:block w-16" />
        </div>
      </div>
      <header className="relative h-16 mx-auto border-b duration-200 bg-[#121216] border-[#30303a]">
        <nav className="content-container txt-xsmall-plus text-ui-fg-subtle flex items-center justify-between w-full h-full text-small-regular">
          <div className="flex-1 basis-0 h-full flex items-center">
            <div className="h-full">
              <SideMenu regions={regions} locales={locales} currentLocale={currentLocale} />
            </div>
          </div>

          <div className="flex items-center h-full">
            <LocalizedClientLink
              href="/"
              className="txt-compact-xlarge-plus hover:text-ui-fg-base uppercase"
              data-testid="nav-store-link"
            >
              {strings.storeName}
            </LocalizedClientLink>
          </div>

          <div className="hidden medium:flex items-center gap-x-6 h-full uppercase text-xs font-semibold">
            <LocalizedClientLink href="/store" className="hover:text-[#ccff00]">
              {strings.navAll}
            </LocalizedClientLink>
            {topCategories.map((c) => (
              <LocalizedClientLink
                key={c.id}
                href={`/categories/${c.handle}`}
                className="hover:text-[#ccff00]"
              >
                {c.name}
              </LocalizedClientLink>
            ))}
            <LocalizedClientLink href="/store" className="hover:text-[#ccff00]">
              {strings.navPromos}
            </LocalizedClientLink>
          </div>

          <div className="flex items-center gap-x-6 h-full flex-1 basis-0 justify-end">
            <LanguageToggle currentLocale={currentLocale} />
            <Search currentLocale={currentLocale} />
            <div className="hidden small:flex items-center gap-x-6 h-full">
              <LocalizedClientLink
                className="hover:text-ui-fg-base"
                href="/account"
                data-testid="nav-account-link"
              >
                {strings.account}
              </LocalizedClientLink>
            </div>
            <Suspense
              fallback={
                <LocalizedClientLink
                  className="hover:text-ui-fg-base flex gap-2"
                  href="/cart"
                  data-testid="nav-cart-link"
                >
                  {strings.cart} (0)
                </LocalizedClientLink>
              }
            >
              <CartButton currentLocale={currentLocale} />
            </Suspense>
          </div>
        </nav>
      </header>
    </div>
  )
}
