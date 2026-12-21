import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Target } from "@medusajs/icons"
import { useEffect } from "react"

// Merged into /app/store-settings (Simo 2026-12-21): old link redirects there.
const Redirect = () => {
  useEffect(() => { window.location.replace("/app/store-settings") }, [])
  return null
}
export default Redirect
export const config = defineRouteConfig({ icon: Target })
