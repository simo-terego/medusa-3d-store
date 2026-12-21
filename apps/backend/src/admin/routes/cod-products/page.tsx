import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArchiveBox } from "@medusajs/icons"
import CodPage from "../cod/page"
const Page = () => <CodPage section="products" />
export const config = defineRouteConfig({ icon: ArchiveBox, label: "lamsaMenu.products", rank: 5, translationNs: "translation" })
export default Page
