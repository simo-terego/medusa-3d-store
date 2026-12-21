import { whatsappLink } from "@lib/cod"
import { t } from "@lib/i18n"
import { getLocale } from "@lib/data/locale-actions"

/** Floating WhatsApp button (COD confirmation / questions) — no JS bundle. */
export default async function CodWhatsApp() {
  const locale = await getLocale()
  const label =
    locale?.startsWith("fr")
      ? "Commander sur WhatsApp"
      : locale?.startsWith("en")
        ? "Order on WhatsApp"
        : "طلب عبر واتساب"
  const message =
    locale?.startsWith("fr")
      ? "Bonjour LAMSA, je veux commander (paiement à la livraison)."
      : locale?.startsWith("en")
        ? "Hello LAMSA, I want to order (cash on delivery)."
        : "سلام لمسة، بغيت نطلب بالدفع عند الاستلام."
  void t(locale)
  return (
    <a
      href={whatsappLink(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="lamsa-wa-float fixed bottom-5 end-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-bold text-black shadow-lg"
    >
      <span aria-hidden>💬</span>
      <span className="hidden sm:inline">{label}</span>
    </a>
  )
}
