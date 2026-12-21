import { defineRouteConfig } from "@medusajs/admin-sdk"
import CodPage from "../cod/page"
const Page = () => <CodPage section="profits" />
export const config = defineRouteConfig({ label: "lamsaMenu.profits", rank: 4, translationNs: "translation" })
export default Page
