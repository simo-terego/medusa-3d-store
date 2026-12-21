import { Suspense } from "react"

import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"
import LanguageToggle from "@modules/layout/components/language-toggle"
import { ThemeToggle, WishlistNavLink } from "@modules/home/components/creative/client"
import { t } from "@lib/i18n"
import { getStoreSettings } from "@lib/data/store-settings"

export default async function Nav() {
  const [regions, locales, currentLocale, settings] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
    getStoreSettings(),
  ])

  const strings = t(currentLocale)

  return (
    <div className="sticky top-0 inset-x-0 z-50 group">
      {/* Top COD bar, like jemlaenligne */}
      <div className="lamsa-announce bg-[#0c0c0f] border-b border-[#30303a] text-xs text-[#f2f2f2]">
        <div className="content-container relative flex items-center justify-center py-1">
          <span className="hidden small:block absolute start-6 text-[#a7a7b3]">{strings.currencyMad}</span>
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 px-2 text-center">
            {(currentLocale||"ar").startsWith("fr") ? (settings.announcement_fr || strings.topCod) : (settings.announcement_ar || strings.topCod)}{" "}
            <LocalizedClientLink href="/store" className="rounded-full bg-[#ccff00] px-2.5 py-0.5 font-black text-[#121216] transition hover:brightness-110">
              {(currentLocale||"ar").startsWith("fr") ? (settings.announcement_cta_fr || strings.topCodCta) : (settings.announcement_cta_ar || strings.topCodCta)}
            </LocalizedClientLink>
          </p>
          
        </div>
      </div>
      <header className="relative h-14 mx-auto border-b duration-200 bg-[#121216] border-[#30303a]">
        <nav className="content-container txt-xsmall-plus text-ui-fg-subtle relative flex items-center w-full h-full text-small-regular">
          {/* Menu + category links together at the start side */}
          <div className="flex items-center gap-x-6 h-full">
            <div className="h-full">
              <SideMenu regions={regions} locales={locales} currentLocale={currentLocale} />
            </div>
            <div className="hidden medium:flex items-center gap-x-6 h-full uppercase text-xs font-semibold whitespace-nowrap">
              <LocalizedClientLink href="/store" className="hover:text-[#ccff00]">
                {strings.navAll}
              </LocalizedClientLink>
              <LocalizedClientLink href="/categories/ملابس-نسائية" className="hover:text-[#ccff00]">
                {strings.navWomen}
              </LocalizedClientLink>
              <LocalizedClientLink href="/categories/men-clothing" className="hover:text-[#ccff00]">
                {strings.navMen}
              </LocalizedClientLink>
              <LocalizedClientLink href="/store" className="hover:text-[#ccff00]">
                {strings.navPromos}
              </LocalizedClientLink>
            </div>
          </div>

          {/* Logo truly centered */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center h-full">
            <LocalizedClientLink
              href="/"
              className="flex items-center hover:opacity-90"
              data-testid="nav-store-link"
              aria-label={strings.storeName}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/lamsa-logo-header.png"
                alt={strings.storeName}
                width={700} height={520} decoding="async" className="h-9 w-auto object-contain"
              />
            </LocalizedClientLink>
          </div>

          <div className="flex items-center gap-x-3 small:gap-x-6 h-full ms-auto justify-end">
            <div className="hidden xsmall:block">
              <LanguageToggle currentLocale={currentLocale} />
            </div>
            <ThemeToggle currentLocale={currentLocale} />
            <WishlistNavLink currentLocale={currentLocale} />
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
