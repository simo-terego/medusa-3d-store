"use client"

import { useStoreLocale } from "@lib/hooks/use-locale-strings"
import { useState } from "react"

const STAGES = [
  "new",
  "calling",
  "confirmed",
  "ready_to_ship",
  "dispatched",
  "delivered",
]
const T = {
  ar: {
    title: "تتبع الطلب ديالك",
    sub: "دخل رقم التيليفون اللي طلبتي بيه، وغادي تشوف فين وصل الطلب.",
    phone: "رقم التيليفون (06/07)",
    search: "قلّب على الطلب",
    none: "حتى طلب ما لقينا بهاد الرقم. تأكد من الرقم وعاود المحاولة.",
    error: "وقع مشكل، عاود المحاولة",
    order: "طلب",
    total: "المجموع عند الاستلام", currencyMad: "د.م.",
    stages: {
      new: "توصلنا بالطلب",
      calling: "كنعيطو للتأكيد",
      confirmed: "تأكد الطلب",
      ready_to_ship: "جاهز للإرسال",
      dispatched: "تصيفط — في الطريق",
      delivered: "توصل 🎉",
      returned: "رجع",
      cancelled: "تلغى",
    } as Record<string, string>,
  },
  fr: {
    title: "Suivre votre commande",
    sub: "Entrez le téléphone utilisé pour commander pour voir où en est votre commande.",
    phone: "Téléphone (06/07)",
    search: "Rechercher",
    none: "Aucune commande trouvée avec ce numéro.",
    error: "Un problème est survenu, réessayez",
    order: "Commande",
    total: "Total à la livraison", currencyMad: "DH",
    stages: {
      new: "Commande reçue",
      calling: "Appel de confirmation",
      confirmed: "Confirmée",
      ready_to_ship: "Prête à expédier",
      dispatched: "Expédiée — en route",
      delivered: "Livrée 🎉",
      returned: "Retournée",
      cancelled: "Annulée",
    } as Record<string, string>,
  },
  en: {
    title: "Track your order",
    sub: "Enter the phone you ordered with to see your order status.",
    phone: "Phone (06/07)",
    search: "Search",
    none: "No order found for this number.",
    error: "Something went wrong, retry",
    order: "Order",
    total: "Total on delivery", currencyMad: "MAD",
    stages: {
      new: "Order received",
      calling: "Confirmation call",
      confirmed: "Confirmed",
      ready_to_ship: "Ready to ship",
      dispatched: "Dispatched — on the way",
      delivered: "Delivered 🎉",
      returned: "Returned",
      cancelled: "Cancelled",
    } as Record<string, string>,
  },
}

export default function TrackPage() {
  const locale = useStoreLocale()
  const t = T[locale] ?? T.ar
  const [phone, setPhone] = useState("")
  const [orders, setOrders] = useState<any[] | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      const base =
        process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
      const r = await fetch(`${base}/store/track-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key":
            process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
        },
        body: JSON.stringify({ phone }),
      })
      if (!r.ok) throw new Error(String(r.status))
      const data = await r.json()
      setOrders(data.orders || [])
    } catch {
      setError(t.error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-black">{t.title}</h1>
      <p className="mt-2 opacity-75">{t.sub}</p>
      <form onSubmit={submit} className="mt-6 flex gap-2">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
          type="tel"
          dir="ltr"
          autoComplete="tel"
          aria-label={t.phone}
          inputMode="tel"
          placeholder={t.phone}
          className="min-w-0 flex-1 rounded-xl border border-[#30303a] bg-[#1a1a20] px-4 py-3 text-start outline-none focus:border-[#ccff00]"
        />
        <button
          disabled={busy}
          className="rounded-xl bg-[#ccff00] px-5 py-3 font-black text-black disabled:opacity-60"
        >
          {t.search}
        </button>
      </form>
      {!!error && <p className="mt-4 text-red-400">{error}</p>}
      {orders !== null && !orders.length && <p className="mt-6">{t.none}</p>}
      <div className="mt-8 grid gap-6">
        {(orders || []).map((o) => {
          const idx = STAGES.indexOf(o.stage)
          return (
            <section
              key={o.display_id}
              className="rounded-3xl border border-[#30303a] bg-[#1a1a20] p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong>
                  {t.order} #{o.display_id} · {o.name_masked} · {o.city}
                </strong>
                <span className="font-black text-[#ccff00]">
                  {t.total}: {Number(o.total).toLocaleString("fr-MA")} {t.currencyMad}
                </span>
              </div>
              <p className="mt-1 text-sm opacity-75">{o.items.join("، ")}</p>
              {idx >= 0 ? (
                <ol className="mt-5 grid gap-0">
                  {STAGES.map((s, i) => (
                    <li key={s} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-black ${
                            i <= idx
                              ? "bg-[#ccff00] text-black"
                              : "border border-[#30303a] opacity-50"
                          }`}
                        >
                          {i < idx ? "✓" : i + 1}
                        </span>
                        {i < STAGES.length - 1 && (
                          <span
                            className={`h-8 w-0.5 ${i < idx ? "bg-[#ccff00]" : "bg-[#30303a]"}`}
                          />
                        )}
                      </div>
                      <span
                        className={`pt-1 ${i === idx ? "font-black text-[#ccff00]" : i < idx ? "" : "opacity-50"}`}
                      >
                        {t.stages[s]}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-4 font-black">{t.stages[o.stage] || o.stage}</p>
              )}
            </section>
          )
        })}
      </div>
    </main>
  )
}
