import { defineRouteConfig } from "@medusajs/admin-sdk"
import { TruckFast } from "@medusajs/icons"
import CodPage from "../cod/page"
const Page = () => <CodPage section="ops" />
export const config = defineRouteConfig({ icon: TruckFast, label: "lamsaMenu.ops", rank: 6, translationNs: "translation" })
export default Page
