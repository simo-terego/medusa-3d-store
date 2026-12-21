import { defineRouteConfig } from "@medusajs/admin-sdk"
import { StoreSettingsPage } from "../../lib/settings-form"
export const config = defineRouteConfig({ label: "lamsaMenu.storeSettings", rank: 9, translationNs: "translation" })
export default StoreSettingsPage
