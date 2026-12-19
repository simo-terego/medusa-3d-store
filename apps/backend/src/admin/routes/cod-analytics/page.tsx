import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="analytics" />
export const config = defineRouteConfig({ label: "📈 التحليلات" })
export default Page
