import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Target } from "@medusajs/icons"
import { PixelsPage } from "../../lib/settings-form"
export const config = defineRouteConfig({ icon: Target, label: "lamsaMenu.pixels", rank: 10, translationNs: "translation" })
export default PixelsPage
