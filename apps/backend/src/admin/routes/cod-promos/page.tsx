import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Tag } from "@medusajs/icons"
import { PromosPage } from "../../lib/promos-page"
const Page = () => <PromosPage />
export const config = defineRouteConfig({ icon: Tag, label: "lamsaMenu.promos", rank: 11, translationNs: "translation" })
export default Page
