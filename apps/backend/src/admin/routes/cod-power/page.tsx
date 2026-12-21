import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Bolt } from "@medusajs/icons"
import { useEffect } from "react"

// Merged into the COD dashboard (Simo 2026-12-21): old link redirects there.
const PowerRedirect = () => {
  useEffect(() => { window.location.replace("/app/cod") }, [])
  return null
}
export default PowerRedirect
export const config = defineRouteConfig({ icon: Bolt })
