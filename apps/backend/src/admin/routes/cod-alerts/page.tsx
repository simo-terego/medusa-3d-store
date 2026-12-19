import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="alerts" />
export const config = defineRouteConfig({ label: "🔔 التنبيهات والتذكير" })
export default Page
