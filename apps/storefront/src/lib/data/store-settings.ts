const BACKEND = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
export async function getStoreSettings(): Promise<any> {
  try {
    const r = await fetch(`${BACKEND}/store/store-settings`, {
      headers: { "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "" },
      next: { revalidate: 30 },
    } as any)
    if (!r.ok) return {}
    return (await r.json()).settings || {}
  } catch { return {} }
}
