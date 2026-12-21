import { defineRouteConfig } from "@medusajs/admin-sdk"
import { PixelsPage } from "../../lib/settings-form"
export const config = defineRouteConfig({ label: "lamsaMenu.pixels", rank: 10 })
export default PixelsPage
