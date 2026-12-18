import React, { Suspense } from "react"

import VariantImageGallery from "@modules/products/components/image-gallery/variant-image-gallery"
import ProductActions from "@modules/products/components/product-actions"
import ProductOnboardingCta from "@modules/products/components/product-onboarding-cta"
import ProductTabs from "@modules/products/components/product-tabs"
import RelatedProducts from "@modules/products/components/related-products"
import ProductInfo from "@modules/products/templates/product-info"
import ModelViewer3D from "@modules/products/components/model-viewer-3d"
import DriveVideoFacade from "@modules/products/components/drive-video-facade"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import { notFound } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import { getLocale } from "@lib/data/locale-actions"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
}

const ProductTemplate: React.FC<ProductTemplateProps> = async ({
  product,
  region,
  countryCode,
}) => {
  const locale = await getLocale()
  if (!product || !product.id) {
    return notFound()
  }

  return (
    <>
      <div
        className="content-container  flex flex-col small:flex-row small:items-start py-6 relative"
        data-testid="product-container"
      >
        <div className="flex flex-col small:sticky small:top-48 small:py-0 small:max-w-[300px] w-full py-8 gap-y-6">
          <ProductInfo product={product} />
          <ProductTabs product={product} locale={locale} />
        </div>
        <div className="block w-full relative">
          <VariantImageGallery product={product} />
          {typeof product.metadata?.drive_video_id === "string" &&
            product.metadata.drive_video_id && (
              <div className="mt-4 px-4 small:px-0">
                <DriveVideoFacade
                  fileId={product.metadata.drive_video_id}
                  alt={product.title}
                  currentLocale={locale}
                />
              </div>
            )}
          {typeof product.metadata?.model_3d_url === "string" && (
            <div className="mt-4 px-4 small:px-0">
              <ModelViewer3D
                src={product.metadata.model_3d_url}
                alt={product.title}
                currentLocale={locale}
              />
            </div>
          )}
        </div>
        <div className="flex flex-col small:sticky small:top-48 small:py-0 small:max-w-[300px] w-full py-8 gap-y-12">
          <ProductOnboardingCta />
          <ProductActions product={product} region={region} currentLocale={locale} />
        </div>
      </div>
      <div
        className="content-container my-16 small:my-32"
        data-testid="related-products-container"
      >
        <Suspense fallback={<SkeletonRelatedProducts />}>
          <RelatedProducts product={product} countryCode={countryCode} />
        </Suspense>
      </div>
    </>
  )
}

export default ProductTemplate
