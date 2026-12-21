"use client"

import { HttpTypes } from "@medusajs/types"
import Image from "next/image"
import { useCallback, useEffect, useRef, useState } from "react"

import { t } from "@lib/i18n"
import { driveImageUrl } from "@lib/util/drive-image"
import DriveVideoFacade from "@modules/products/components/drive-video-facade"
import ModelViewer3D from "@modules/products/components/model-viewer-3d"

type Slide =
  | { kind: "image"; id: string; url: string }
  | { kind: "video"; id: string; fileId: string }
  | { kind: "model3d"; id: string; src: string }

type ImageGalleryProps = {
  images: HttpTypes.StoreProductImage[]
  title?: string
  driveVideoId?: string | null
  model3dUrl?: string | null
  currentLocale?: string | null
}

/**
 * AliExpress-style gallery: one big image, thumbnail carousel beside it on
 * desktop / below it on mobile, arrows + swipe + counter. The supplier
 * video and the 3D viewer are extra slides at the end; both stay lazy
 * (nothing loads until the shopper opens that slide and clicks).
 */
const ImageGallery = ({
  images,
  title = "",
  driveVideoId,
  model3dUrl,
  currentLocale,
}: ImageGalleryProps) => {
  const strings = t(currentLocale)
  const slides: Slide[] = [
    ...images
      .filter((i) => !!i.url)
      .map((i) => ({ kind: "image" as const, id: i.id, url: i.url! })),
    ...(driveVideoId
      ? [{ kind: "video" as const, id: "drive-video", fileId: driveVideoId }]
      : []),
    ...(model3dUrl
      ? [{ kind: "model3d" as const, id: "model-3d", src: model3dUrl }]
      : []),
  ]

  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [origin, setOrigin] = useState("50% 50%")
  const touchX = useRef<number | null>(null)
  const thumbsRef = useRef<HTMLDivElement>(null)
  const mountedRef = useRef(false)

  // First photo is always the default view: reset when the product/variant
  // image set changes, never land on the video or 3D slide.
  const slidesKey = slides.map((s) => s.id).join("|")
  useEffect(() => {
    setIndex(0)
    setZoom(false)
  }, [slidesKey])

  // Variant change can shrink the image list: never point past the end.
  const safeIndex = Math.min(index, Math.max(slides.length - 1, 0))
  const current = slides[safeIndex]

  const go = useCallback(
    (next: number) => {
      if (!slides.length) return
      setIndex(((next % slides.length) + slides.length) % slides.length)
      setZoom(false)
    },
    [slides.length]
  )

  // Keep the active thumbnail visible in its carousel (not on first mount,
  // so the page never jumps on load).
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    const el = thumbsRef.current?.children[safeIndex] as
      | HTMLElement
      | undefined
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" })
  }, [safeIndex])

  if (!slides.length) {
    return (
      <div className="aspect-square w-full rounded-2xl bg-[#1a1a20]" />
    )
  }

  const firstImageUrl = slides.find((s) => s.kind === "image")?.url

  return (
    <div dir="ltr" className="flex w-full min-w-0 flex-col small:flex-row gap-3 px-4 small:px-0">
      {/* Main stage */}
      <div
        className={
          "relative order-1 small:order-2 min-w-0 flex-1 aspect-[4/5] small:max-h-[560px] overflow-hidden rounded-2xl border border-[#30303a] select-none bg-[#1a1a20]"
        }
        data-testid="product-gallery"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(safeIndex - 1)
          if (e.key === "ArrowRight") go(safeIndex + 1)
        }}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          if (Math.abs(dx) > 40) go(safeIndex + (dx < 0 ? 1 : -1))
          touchX.current = null
        }}
        onMouseMove={(e) => {
          if (current.kind !== "image") return
          const r = e.currentTarget.getBoundingClientRect()
          setOrigin(
            `${((e.clientX - r.left) / r.width) * 100}% ${
              ((e.clientY - r.top) / r.height) * 100
            }%`
          )
        }}
        onMouseEnter={() => current.kind === "image" && setZoom(true)}
        onMouseLeave={() => setZoom(false)}
      >
        {current.kind === "image" && (
          <Image
            key={current.id}
            src={driveImageUrl(current.url, 900)!}
            alt={title || `Product image ${safeIndex + 1}`}
            fill
            priority={safeIndex === 0}
            sizes="(max-width: 768px) 100vw, 700px"
            className="object-cover object-top transition-transform duration-200"
            style={{
              transform: zoom ? "scale(1.7)" : "scale(1)",
              transformOrigin: origin,
            }}
          />
        )}
        {current.kind === "video" && (
          <div className="absolute inset-0 overflow-y-auto p-3 flex items-start justify-center">
            <DriveVideoFacade
              fileId={current.fileId}
              alt={title}
              currentLocale={currentLocale}
            />
          </div>
        )}
        {current.kind === "model3d" && (
          <>
            {/* Product photo stays visible behind a small corner 3D button;
                the viewer only takes over after an explicit click. */}
            {firstImageUrl && (
              <Image
                src={driveImageUrl(firstImageUrl, 900)!}
                alt={title}
                fill
                sizes="(max-width: 768px) 100vw, 700px"
                className="object-cover object-top"
              />
            )}
            <ModelViewer3D
              src={current.src}
              alt={title}
              currentLocale={currentLocale}
              compact
            />
          </>
        )}

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label={strings.prevPhoto}
              onClick={() => go(safeIndex - 1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-xl text-[#f2f2f2] hover:bg-[#ccff00] hover:text-black transition-colors"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label={strings.nextPhoto}
              onClick={() => go(safeIndex + 1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-xl text-[#f2f2f2] hover:bg-[#ccff00] hover:text-black transition-colors"
            >
              ›
            </button>
            <span className="absolute bottom-2 right-2 z-10 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-[#f2f2f2]">
              {safeIndex + 1}/{slides.length}
            </span>
          </>
        )}
      </div>

      {/* Thumbnail carousel: below on mobile, beside on desktop */}
      {slides.length > 1 && (
        <div
          ref={thumbsRef}
          className="order-2 small:order-1 flex shrink-0 small:flex-col gap-2 overflow-x-auto small:overflow-x-visible small:overflow-y-auto small:max-h-[640px] pb-1 small:pb-0 small:pr-1"
          data-testid="product-gallery-thumbs"
        >
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => go(i)}
              aria-label={
                slide.kind === "video"
                  ? strings.watchVideo
                  : slide.kind === "model3d"
                    ? strings.view3d
                    : `Photo ${i + 1}`
              }
              aria-pressed={i === safeIndex}
              className={
                "relative h-16 w-16 small:h-20 small:w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-[#1a1a20] transition-colors " +
                (i === safeIndex
                  ? "border-[#ccff00]"
                  : "border-[#30303a] opacity-70 hover:opacity-100 hover:border-[#f2f2f2]")
              }
            >
              {slide.kind === "image" && (
                <Image
                  src={driveImageUrl(slide.url, 160)!}
                  alt=""
                  fill
                  loading="lazy"
                  sizes="80px"
                  className="object-cover"
                />
              )}
              {slide.kind === "video" && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://lh3.googleusercontent.com/d/${encodeURIComponent(slide.fileId)}=w200`}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ccff00] text-xs text-black">
                      ▶
                    </span>
                  </span>
                </>
              )}
              {slide.kind === "model3d" && (
                <>
                  {firstImageUrl && (
                    <Image
                      src={driveImageUrl(firstImageUrl, 160)!}
                      alt=""
                      fill
                      loading="lazy"
                      sizes="80px"
                      className="object-cover opacity-60"
                    />
                  )}
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="rounded-full bg-[#ccff00] px-2 py-0.5 text-xs font-black text-black">
                      3D
                    </span>
                  </span>
                </>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default ImageGallery
