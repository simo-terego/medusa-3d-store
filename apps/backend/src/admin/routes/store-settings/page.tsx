import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Swatch } from "@medusajs/icons"
import { SettingsHub } from "../../lib/settings-form"
export const config = defineRouteConfig({ icon: Swatch, label: "lamsaMenu.storeSettings", rank: 11, translationNs: "translation" })
export default SettingsHub
