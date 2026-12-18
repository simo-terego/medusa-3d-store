"use client"

import Back from "@modules/common/icons/back"
import FastDelivery from "@modules/common/icons/fast-delivery"
import Refresh from "@modules/common/icons/refresh"

import Accordion from "./accordion"
import { HttpTypes } from "@medusajs/types"
import { t } from "@lib/i18n"

type ProductTabsProps = {
  product: HttpTypes.StoreProduct
  locale?: string
}

const ProductTabs = ({ product, locale }: ProductTabsProps) => {
  const strings: any = t(locale as any)
  const tabs = [
    {
      label: strings.productInfo,
      component: <ProductInfoTab product={product} locale={locale} />,
    },
    {
      label: strings.shippingReturns,
      component: <ShippingInfoTab locale={locale} />,
    },
  ]

  return (
    <div className="w-full">
      <Accordion type="multiple">
        {tabs.map((tab, i) => (
          <Accordion.Item
            key={i}
            title={tab.label}
            headingSize="medium"
            value={tab.label}
          >
            {tab.component}
          </Accordion.Item>
        ))}
      </Accordion>
    </div>
  )
}

const ProductInfoTab = ({ product, locale }: ProductTabsProps) => {
  const strings: any = t(locale as any)
  return (
    <div className="text-small-regular py-8">
      <div className="grid grid-cols-2 gap-x-8">
        <div className="flex flex-col gap-y-4">
          <div>
            <span className="font-semibold">{strings.material}</span>
            <p>{product.material ? product.material : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">{strings.origin}</span>
            <p>{product.origin_country ? product.origin_country : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">{strings.type}</span>
            <p>{product.type ? product.type.value : "-"}</p>
          </div>
        </div>
        <div className="flex flex-col gap-y-4">
          <div>
            <span className="font-semibold">{strings.weight}</span>
            <p>{product.weight ? `${product.weight} g` : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">{strings.dimensions}</span>
            <p>
              {product.length && product.width && product.height
                ? `${product.length}L x ${product.width}W x ${product.height}H`
                : "-"}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

const ShippingInfoTab = ({ locale }: { locale?: string }) => {
  const strings: any = t(locale as any)
  return (
    <div className="text-small-regular py-8">
      <div className="grid grid-cols-1 gap-y-8">
        <div className="flex items-start gap-x-2">
          <FastDelivery />
          <div>
            <span className="font-semibold">{strings.fastDelivery}</span>
<p className="max-w-sm">{strings.fastDeliveryText}</p>
          </div>
        </div>
        <div className="flex items-start gap-x-2">
          <Refresh />
          <div>
            <span className="font-semibold">{strings.exchanges}</span>
<p className="max-w-sm">{strings.exchangesText}</p>
          </div>
        </div>
        <div className="flex items-start gap-x-2">
          <Back />
          <div>
            <span className="font-semibold">{strings.returns}</span>
<p className="max-w-sm">{strings.returnsText}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductTabs
