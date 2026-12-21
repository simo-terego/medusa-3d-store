import { Text } from "@modules/common/components/ui"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { getLocale } from "@lib/data/locale-actions"
import { whatsappLink } from "@lib/cod"
import { t } from "@lib/i18n"

export default async function Footer() {
  const strings = t(await getLocale())

  const categoryLinks = [
    { label: strings.navWomen, href: "/categories/ملابس-نسائية" },
    { label: strings.catShoes, href: "/categories/women-pyjamas" },
    { label: strings.catTrench, href: "/categories/women-trenches-coats" },
    { label: strings.catClothes, href: "/categories/women-sets-tracksuits" },
    { label: strings.catWatch, href: "/categories/women-dresses" },
    { label: strings.catChemises, href: "/categories/women-shirts" },
    { label: strings.navMen, href: "/categories/men-clothing" },
  ]

  const serviceLinks = [
    { label: strings.shippingInfo, href: "/shipping" },
    { label: strings.returnPolicy, href: "/returns" },
    { label: strings.terms, href: "/terms" },
    { label: strings.privacy, href: "/privacy" },
    { label: strings.contact, href: "/contact" },
    { label: strings.search, href: "/search" },
    { label: strings.trackOrder, href: "/track" },
  ]

  return (
    <footer className="lamsa-footer border-t border-[#30303a] bg-[#0c0c0f] w-full">
      <div className="content-container flex flex-col w-full">
        <div className="flex flex-col gap-y-10 md:flex-row items-start justify-between py-14">
          <div className="max-w-xs">
            <LocalizedClientLink
              href="/"
              className="txt-compact-xlarge-plus text-ui-fg-subtle hover:text-ui-fg-base uppercase whitespace-nowrap"
            >
              {strings.storeName}
            </LocalizedClientLink>
            <p className="mt-3 text-sm text-ui-fg-subtle">{strings.footerTagline}</p>
            <p className="mt-3 text-sm font-bold text-[#ccff00]">
              {strings.trustCod} · {strings.trustFree}
            </p>
          </div>
          <div className="text-small-regular gap-10 md:gap-x-16 grid grid-cols-2 sm:grid-cols-3">
            <div className="flex flex-col gap-y-2">
              <span className="txt-small-plus txt-ui-fg-base">{strings.categories}</span>
              <ul className="grid grid-cols-1 gap-2" data-testid="footer-categories">
                {categoryLinks.map((link) => (
                  <li key={link.href} className="text-ui-fg-subtle txt-small">
                    <LocalizedClientLink
                      className="hover:text-[#ccff00]"
                      href={link.href}
                      data-testid="category-link"
                    >
                      {link.label}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-y-2">
              <span className="txt-small-plus txt-ui-fg-base">{strings.customerService}</span>
              <ul className="grid grid-cols-1 gap-y-2 text-ui-fg-subtle txt-small">
                {serviceLinks.map((link) => (
                  <li key={link.href}>
                    <LocalizedClientLink className="hover:text-[#ccff00]" href={link.href}>
                      {link.label}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-y-2">
              <span className="txt-small-plus txt-ui-fg-base">{strings.contact}</span>
              <ul className="grid grid-cols-1 gap-y-2 text-ui-fg-subtle txt-small">
                <li>
                  <a
                    href={whatsappLink(strings.whatsappProductMsg.replace("{title}", "LAMSA").replace(" — {price}", ""))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#ccff00] font-semibold"
                  >
                    {strings.whatsappOrder}
                  </a>
                </li>
                <li dir="ltr" className="text-start"><a href="tel:+212664880065" className="hover:text-[#ccff00] font-semibold">0664 88 00 65</a></li>
                <li>{strings.trustCod}</li>
                <li>{strings.trustFreeText}</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="flex w-full mb-10 flex-col gap-2 sm:flex-row justify-between text-ui-fg-muted border-t border-[#30303a] pt-6">
          <Text className="txt-compact-small">
            © {new Date().getFullYear()} {strings.storeName}. {strings.rights}
          </Text>
          <Text className="txt-compact-small">{strings.topCod}</Text>
        </div>
      </div>
    </footer>
  )
}
