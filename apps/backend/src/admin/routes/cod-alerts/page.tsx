import { defineRouteConfig } from "@medusajs/admin-sdk"
import { BellAlert } from "@medusajs/icons"
import CodPage from "../cod/page"
const Page = () => <CodPage section="alerts" />
export const config = defineRouteConfig({ icon: BellAlert, label: "lamsaMenu.alerts", rank: 3, translationNs: "translation" })
export default Page
