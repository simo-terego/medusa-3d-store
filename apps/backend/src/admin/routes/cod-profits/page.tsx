import { defineRouteConfig } from "@medusajs/admin-sdk"
import { CurrencyDollar } from "@medusajs/icons"
import CodPage from "../cod/page"
const Page = () => <CodPage section="profits" />
export const config = defineRouteConfig({ icon: CurrencyDollar, label: "lamsaMenu.profits", rank: 4, translationNs: "translation" })
export default Page
