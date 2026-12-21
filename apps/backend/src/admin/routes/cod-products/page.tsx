import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="products" />
export const config = defineRouteConfig({ label: "lamsaMenu.products", rank: 8, translationNs: "translation" })
export default Page
