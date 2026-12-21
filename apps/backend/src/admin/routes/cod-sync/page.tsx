import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArrowPath } from "@medusajs/icons"
import { useEffect } from "react"

// Merged into /app/cod-ops (Simo 2026-12-21): old link redirects there.
const Redirect = () => {
  useEffect(() => { window.location.replace("/app/cod-ops") }, [])
  return null
}
export default Redirect
export const config = defineRouteConfig({ icon: ArrowPath })
