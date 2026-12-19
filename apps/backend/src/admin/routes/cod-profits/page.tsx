import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="profits" />
export const config = defineRouteConfig({ label: "💰 أرباح الأفيلييت" })
export default Page
