import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="alerts" />
export const config = defineRouteConfig({ label: "lamsaMenu.alerts", rank: 3, translationNs: "translation" })
export default Page
