import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="products" />
export const config = defineRouteConfig({ label: "📦 المنتجات والستوك" })
export default Page
