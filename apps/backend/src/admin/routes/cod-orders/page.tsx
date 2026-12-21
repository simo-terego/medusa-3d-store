import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Receipt } from "@medusajs/icons"
import CodPage from "../cod/page"
const Page = () => <CodPage section="orders" />
export const config = defineRouteConfig({ icon: Receipt, label: "lamsaMenu.orders", rank: 2, translationNs: "translation" })
export default Page
