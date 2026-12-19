import { defineRouteConfig } from "@medusajs/admin-sdk"
import { StoreSettingsPage } from "../../lib/settings-form"
export const config = defineRouteConfig({ label: "🎨 إعدادات الواجهة" })
export default StoreSettingsPage
