import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import TrackEvent from "@modules/pixels/track-event"
import { driveImageUrl } from "@lib/util/drive-image"
import LpForm from "@modules/lp/lp-form"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

type Props = { params: Promise<{ countryCode: string; handle: string }> }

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

/** Ad landing page: one product, COD form, no distractions. /ma/lp/<handle> */
export default async function LpPage(props: Props) {
  const { countryCode, handle } = await props.params
  const region = await getRegion(countryCode)
  if (!region) notFound()
  const product = await listProducts({
    countryCode,
    queryParams: { handle },
  }).then(({ response }) => response.products[0])
  if (!product) notFound()

  const variants = (product.variants || [])
    .map((v: any) => ({
      id: v.id,
      title: v.title,
      price: Number(v.calculated_price?.calculated_amount || 0),
    }))
    .filter((v) => v.price > 0)
  const price = Math.min(...variants.map((v) => v.price))
  const images = (product.images || []).map((i: any) => driveImageUrl(i.url, 900)).slice(0, 4)
  const freeShipping =
    product.metadata?.free_shipping === "true" ||
    product.metadata?.shipping_included === "true"

  return (
    <><TrackEvent event="ViewContent" value={price} contentIds={[product.id]} contentName={product.title} /><main className="min-h-screen bg-[#121216] text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 small:grid-cols-2 small:py-14">
        <section>
          <p className="mb-3 font-black text-[#ccff00]">لمسة LAMSA</p>
          {images[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={images[0]}
              alt={product.title}
              className="aspect-[4/5] w-full rounded-3xl object-cover"
            />
          )}
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-3 gap-3">
              {images.slice(1).map((src: string) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={src}
                  src={src}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full rounded-2xl object-cover"
                />
              ))}
            </div>
          )}
        </section>
        <section className="flex flex-col gap-4">
          <h1 className="text-3xl font-black leading-tight small:text-4xl">
            {product.title}
          </h1>
          <div className="flex items-baseline gap-3">
            <strong className="text-4xl font-black text-[#ccff00]">
              {price.toLocaleString("fr-MA")} د.م.
            </strong>
            {freeShipping && (
              <span className="rounded-full border border-[#ccff00]/50 px-3 py-1 text-sm font-bold text-[#ccff00]">
                توصيل مجاني
              </span>
            )}
          </div>
          {product.description && (
            <p className="leading-8 text-white/75">{product.description}</p>
          )}
          <LpForm
            variants={variants}
            countryCode={countryCode}
            freeShipping={freeShipping}
          />
        </section>
      </div>
    </main></>
  )
}
