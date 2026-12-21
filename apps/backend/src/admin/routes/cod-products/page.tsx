import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArchiveBox } from "@medusajs/icons"
import { ProductsPage } from "../../lib/products-page"
const Page = () => <ProductsPage />
export const config = defineRouteConfig({ icon: ArchiveBox, label: "lamsaMenu.products", rank: 7, translationNs: "translation" })
export default Page
