import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChartActivity } from "@medusajs/icons"
import { useEffect } from "react"

// Merged into /app/cod (Simo 2026-12-21): old link redirects there.
const Redirect = () => {
  useEffect(() => { window.location.replace("/app/cod") }, [])
  return null
}
export default Redirect
export const config = defineRouteConfig({ icon: ChartActivity })
