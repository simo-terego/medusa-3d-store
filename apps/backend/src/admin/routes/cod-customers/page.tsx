import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Users } from "@medusajs/icons"
import CodPage from "../cod/page"
const Page = () => <CodPage section="customers" />
export const config = defineRouteConfig({ icon: Users, label: "lamsaMenu.customers", rank: 7, translationNs: "translation" })
export default Page
