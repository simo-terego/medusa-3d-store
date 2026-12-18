import { HttpTypes } from "@medusajs/types"
import Input from "@modules/common/components/input"
import React, { useState } from "react"
import { COD_ZONES } from "@lib/cod"
import { useLocaleStrings, useStoreLocale } from "@lib/hooks/use-locale-strings"

/**
 * Short Morocco COD checkout form: name, phone, city, address/quartier,
 * optional note. No email/account/company/postal code required.
 */
const CITIES: { city: string; zone: string }[] = [
  { city: "الدار البيضاء", zone: "casablanca" },
  { city: "المحمدية", zone: "casablanca" },
  { city: "الرباط", zone: "big-cities" },
  { city: "سلا", zone: "big-cities" },
  { city: "مراكش", zone: "big-cities" },
  { city: "أكادير", zone: "big-cities" },
  { city: "فاس", zone: "big-cities" },
  { city: "مكناس", zone: "big-cities" },
  { city: "طنجة", zone: "north" },
  { city: "تطوان", zone: "north" },
  { city: "وجدة", zone: "north" },
  { city: "العيون", zone: "south" },
  { city: "الداخلة", zone: "south" },
  { city: "مدينة أخرى", zone: "big-cities" },
]

const ShippingAddress = ({
  cart,
}: {
  customer: HttpTypes.StoreCustomer | null
  cart: HttpTypes.StoreCart | null
  checked: boolean
  onChange: () => void
}) => {
  const [formData, setFormData] = useState<Record<string, string>>({
    "shipping_address.first_name":
      [cart?.shipping_address?.first_name, cart?.shipping_address?.last_name]
        .filter(Boolean)
        .join(" ") || "",
    "shipping_address.address_1": cart?.shipping_address?.address_1 || "",
    "shipping_address.city": cart?.shipping_address?.city || "الدار البيضاء",
    "shipping_address.phone": cart?.shipping_address?.phone || "",
    email: cart?.email || "",
    note: "",
  })
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const strings = useLocaleStrings()
  const locale = useStoreLocale()
  const zone = COD_ZONES.find(
    (z) => z.code === CITIES.find((c) => c.city === formData["shipping_address.city"])?.zone
  )

  return (
    <div className="grid grid-cols-1 gap-4">
      <input type="hidden" name="shipping_address.country_code" value="ma" />
      <input type="hidden" name="same_as_billing" value="on" />
      <Input
        label={strings.fullName}
        name="shipping_address.first_name"
        autoComplete="name"
        value={formData["shipping_address.first_name"]}
        onChange={handleChange}
        required
        data-testid="shipping-first-name-input"
      />
      <Input
        label={strings.phoneWhatsapp}
        name="shipping_address.phone"
        autoComplete="tel"
        inputMode="tel"
        pattern="(\+212|00212|0)[67][0-9]{8}"
        title={strings.phoneTitle}
        value={formData["shipping_address.phone"]}
        onChange={handleChange}
        required
        data-testid="shipping-phone-input"
      />
      <label className="flex flex-col gap-y-2 text-small-regular">
        {strings.city}
        <select
          name="shipping_address.city"
          value={formData["shipping_address.city"]}
          onChange={handleChange}
          required
          data-testid="shipping-city-input"
          className="h-11 rounded-rounded border border-ui-border-base bg-ui-bg-field px-3"
        >
          {CITIES.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city} — {strings.shipping}{" "}
              {COD_ZONES.find((z) => z.code === c.zone)?.feeMad} {locale === "ar" ? "درهم" : "DH"}
            </option>
          ))}
        </select>
        {zone && (
          <span className="text-ui-fg-subtle">
            {strings.shipping}: {zone.feeMad}{" "}
            {locale === "ar" ? "درهم" : "DH"} · {strings.codDeliveryNote}
          </span>
        )}
      </label>
      <Input
        label={strings.addressQuartier}
        name="shipping_address.address_1"
        autoComplete="address-line1"
        value={formData["shipping_address.address_1"]}
        onChange={handleChange}
        required
        data-testid="shipping-address-input"
      />
      <Input
        label={strings.noteOptional}
        name="note"
        value={formData.note}
        onChange={handleChange}
        data-testid="shipping-note-input"
      />
      <Input
        label={strings.emailOptional}
        name="email"
        type="email"
        autoComplete="email"
        value={formData.email}
        onChange={handleChange}
        data-testid="shipping-email-input"
      />
    </div>
  )
}

export default ShippingAddress
