import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Swatch } from "@medusajs/icons"
import { StoreSettingsPage } from "../../lib/settings-form"
export const config = defineRouteConfig({ icon: Swatch, label: "lamsaMenu.storeSettings", rank: 10, translationNs: "translation" })
export default StoreSettingsPage
