import { isFreeShippingProduct } from "@lib/cod"
import { getLocale } from "@lib/data/locale-actions"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { driveImageUrl } from "@lib/util/drive-image"
import LpForm from "@modules/lp/lp-form"
import LpGallery from "@modules/lp/lp-gallery"
import TrackEvent from "@modules/pixels/track-event"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

type Props = {
  params: Promise<{ countryCode: string; handle: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const

/** Whitelist + sanitize ad attribution params (stored on cart -> order). */
const attributionFrom = (sp: Record<string, string | string[] | undefined>) => {
  const out: Record<string, string> = {}
  for (const k of UTM_KEYS) {
    const raw = Array.isArray(sp[k]) ? sp[k][0] : sp[k]
    const clean = String(raw || "")
      .replace(/[<>"'`]/g, "")
      .trim()
      .slice(0, 120)
    if (clean) out[k] = clean
  }
  return out
}

type LpLocale = "ar" | "fr" | "en"
const localeFrom = async (
  sp: Record<string, string | string[] | undefined>
): Promise<LpLocale> => {
  const lang = String(Array.isArray(sp.lang) ? sp.lang[0] : sp.lang || "").toLowerCase()
  if (lang.startsWith("fr")) return "fr"
  if (lang.startsWith("en")) return "en"
  if (lang.startsWith("ar")) return "ar"
  const cookie = await getLocale().catch(() => "ar-MA")
  return cookie.startsWith("fr") ? "fr" : cookie.startsWith("en") ? "en" : "ar"
}

const T: Record<LpLocale, {
  freeShip: string; cod: string; confirm: string; exchange: string; delivery: string
  sizes: string; watch: string; save: string; currencyMad: string; howTitle: string; how: string[]
}> = {
  ar: {
    freeShip: "توصيل مجاني — داخل في الثمن",
    cod: "الدفع عند الاستلام",
    confirm: "كنتصلو بيك للتأكيد قبل الإرسال",
    exchange: "تبديل المقاس عبر واتساب",
    delivery: "التوصيل 24–48 ساعة في المغرب كامل",
    sizes: "المقاسات المتوفرة",
    watch: "شوف الفيديو",
    save: "وفّر",
    currencyMad: "د.م.",
    howTitle: "كيفاش كيخدم الطلب؟",
    how: [
      "عمّر الاسم والتيليفون والمدينة والحي",
      "كنتصلو بيك للتأكيد قبل الإرسال",
      "خلّص نقداً غير ملي توصلك الطلبية",
    ],
  },
  fr: {
    freeShip: "Livraison gratuite — incluse dans le prix",
    cod: "Paiement à la livraison",
    confirm: "Appel de confirmation avant l'envoi",
    exchange: "Échange de taille via WhatsApp",
    delivery: "Livraison 24–48 h partout au Maroc",
    sizes: "Tailles disponibles",
    watch: "Voir la vidéo",
    save: "Économisez",
    currencyMad: "DH",
    howTitle: "Comment ça marche ?",
    how: [
      "Remplissez nom, téléphone, ville et quartier",
      "On vous appelle pour confirmer avant l'envoi",
      "Payez en espèces seulement à la réception",
    ],
  },
  en: {
    freeShip: "Free delivery — included in price",
    cod: "Cash on delivery",
    confirm: "Confirmation call before dispatch",
    exchange: "Size exchange via WhatsApp",
    delivery: "Delivery 24–48h across Morocco",
    sizes: "Available sizes",
    watch: "Watch the video",
    save: "Save",
    currencyMad: "MAD",
    howTitle: "How ordering works",
    how: [
      "Fill in name, phone, city and district",
      "We call you to confirm before dispatch",
      "Pay cash only when it arrives",
    ],
  },
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { countryCode, handle } = await props.params
  const product = await listProducts({
    countryCode,
    queryParams: { handle },
  }).then(({ response }) => response.products[0])
  if (!product) return {}
  return {
    title: `${product.title} | لمسة LAMSA`,
    description: product.description || product.title,
    openGraph: {
      title: product.title,
      description: product.description || product.title,
      images: product.thumbnail ? [product.thumbnail] : [],
    },
  }
}

/**
 * Ad landing page: one product, photos/video, benefits, price + free
 * delivery, size picker, one-step COD form, sticky order bar.
 * /ma/lp/<handle>?utm_source=facebook&utm_campaign=...&lang=fr
 * UTM is captured into cart metadata, which Medusa copies to the order.
 */
export default async function LpPage(props: Props) {
  const { countryCode, handle } = await props.params
  const sp = await props.searchParams
  const locale = await localeFrom(sp)
  const t = T[locale]
  const region = await getRegion(countryCode)
  if (!region) notFound()
  const product = await listProducts({
    countryCode,
    queryParams: { handle },
  }).then(({ response }) => response.products[0])
  if (!product) notFound()

  const variants = (product.variants || [])
    .map((v) => ({
      id: v.id,
      title:
        (v.options || []).map((o) => o.value).filter(Boolean).join(" / ") ||
        v.title ||
        "",
      price: Number(v.calculated_price?.calculated_amount || 0),
      originalPrice: Number(v.calculated_price?.original_amount || 0),
      available: !(
        v.manage_inventory &&
        !v.allow_backorder &&
        v.inventory_quantity != null &&
        Number(v.inventory_quantity) <= 0
      ),
    }))
    .filter((v) => v.price > 0)
  if (!variants.length) notFound()
  const price = Math.min(...variants.map((v) => v.price))
  const originalPrice = Math.max(...variants.map((v) => v.originalPrice || 0))
  const images = (product.images || [])
    .map((i) => ({
      src: driveImageUrl(i.url, 900) || "",
      thumb: driveImageUrl(i.url, 160) || "",
    }))
    .filter((i) => i.src)
    .slice(0, 8)
  if (!images.length && product.thumbnail) {
    images.push({
      src: driveImageUrl(product.thumbnail, 900) || product.thumbnail,
      thumb: driveImageUrl(product.thumbnail, 160) || product.thumbnail,
    })
  }
  const freeShipping = isFreeShippingProduct(product)
  const md = (product.metadata || {}) as Record<string, unknown>
  const description =
    (locale === "fr" && typeof md.description_fr === "string" && md.description_fr) ||
    (locale === "ar" && typeof md.description_ar === "string" && md.description_ar) ||
    (locale === "en" && typeof md.description_en === "string" && md.description_en) ||
    product.description ||
    ""
  // Benefits: product metadata when present (benefits_ar/fr, "|" separated
  // or array), otherwise only real service facts — no invented claims.
  const rawBenefits = md[`benefits_${locale}`] || md.benefits
  const benefits: string[] = (
    Array.isArray(rawBenefits)
      ? rawBenefits
      : typeof rawBenefits === "string"
        ? rawBenefits.split("|")
        : []
  )
    .map((b) => String(b).trim())
    .filter(Boolean)
    .slice(0, 6)
  if (!benefits.length) {
    if (freeShipping) benefits.push(t.freeShip)
    benefits.push(t.cod, t.confirm, t.delivery, t.exchange)
  }
  const sizes = variants.filter((v) => v.available).map((v) => v.title)
  const driveVideoId =
    typeof md.drive_video_id === "string" ? md.drive_video_id : undefined
  const videoUrl =
    typeof md.video_url === "string" && /^https:\/\//.test(md.video_url)
      ? md.video_url
      : undefined
  const fmt = (n: number) => `${n.toLocaleString("fr-MA")} ${t.currencyMad}`

  return (
    <>
      <TrackEvent
        event="ViewContent"
        value={price}
        contentIds={[product.id]}
        contentName={product.title}
      />
      <main
        dir={locale === "ar" ? "rtl" : "ltr"}
        lang={locale === "ar" ? "ar-MA" : locale === "fr" ? "fr-FR" : "en-US"}
        className="min-h-screen bg-[#121216] pb-28 text-white"
      >
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 small:grid-cols-2 small:py-14">
          <section>
            <p className="mb-3 font-black text-[#ccff00]">لمسة LAMSA</p>
            <LpGallery
              images={images}
              title={product.title}
              driveVideoId={driveVideoId}
              videoUrl={videoUrl}
              locale={locale}
              watchLabel={t.watch}
            />
          </section>
          <section className="flex flex-col gap-4">
            <h1 className="text-3xl font-black leading-tight small:text-4xl">
              {product.title}
            </h1>
            <div className="flex flex-wrap items-baseline gap-3">
              <strong className="text-4xl font-black text-[#ccff00]">{fmt(price)}</strong>
              {originalPrice > price && (
                <>
                  <span className="text-lg text-white/50 line-through">{fmt(originalPrice)}</span>
                  <span className="rounded-full bg-[#ccff00] px-3 py-1 text-sm font-black text-black">
                    {t.save} {fmt(originalPrice - price)}
                  </span>
                </>
              )}
              {freeShipping && (
                <span className="rounded-full border border-[#ccff00]/50 px-3 py-1 text-sm font-bold text-[#ccff00]">
                  🚚 {t.freeShip}
                </span>
              )}
            </div>
            {description && <p className="leading-8 text-white/75">{description}</p>}
            <ul className="grid gap-2">
              {benefits.map((b) => (
                <li key={b} className="flex items-start gap-2 text-white/85">
                  <span className="mt-0.5 font-black text-[#ccff00]">✓</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            {sizes.length > 1 && (
              <p className="text-sm text-white/60">
                {t.sizes}: {sizes.join(" · ")}
              </p>
            )}
            <LpForm
              variants={variants}
              countryCode={countryCode}
              freeShipping={freeShipping}
              initialLocale={locale}
              attribution={attributionFrom(sp)}
              handle={handle}
            />
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <h2 className="mb-2 font-black">{t.howTitle}</h2>
              <ol className="grid gap-1 text-sm text-white/75">
                {t.how.map((step: string, i: number) => (
                  <li key={step}>
                    <strong className="text-[#ccff00]">{i + 1}.</strong> {step}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      </main>
    </>
  )
}
