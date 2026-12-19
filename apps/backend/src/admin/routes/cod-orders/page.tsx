import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="orders" />
export const config = defineRouteConfig({ label: "🧾 طلبات COD" })
export default Page
