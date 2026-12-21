import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="sync" />
export const config = defineRouteConfig({ label: "lamsaMenu.sync", rank: 5, translationNs: "translation" })
export default Page
