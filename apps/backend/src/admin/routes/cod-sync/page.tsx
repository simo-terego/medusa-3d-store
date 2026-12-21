import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArrowPath } from "@medusajs/icons"
import CodPage from "../cod/page"
const Page = () => <CodPage section="sync" />
export const config = defineRouteConfig({ icon: ArrowPath, label: "lamsaMenu.sync", rank: 10, translationNs: "translation" })
export default Page
