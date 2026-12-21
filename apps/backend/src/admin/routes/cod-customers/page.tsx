import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="customers" />
export const config = defineRouteConfig({ label: "lamsaMenu.customers", rank: 7, translationNs: "translation" })
export default Page
