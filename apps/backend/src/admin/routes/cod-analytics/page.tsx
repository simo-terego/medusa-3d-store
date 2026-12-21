import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChartActivity } from "@medusajs/icons"
import CodPage from "../cod/page"
const Page = () => <CodPage section="analytics" />
export const config = defineRouteConfig({ icon: ChartActivity, label: "lamsaMenu.analytics", rank: 6, translationNs: "translation" })
export default Page
