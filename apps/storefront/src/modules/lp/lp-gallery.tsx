"use client"

import DriveVideoFacade from "@modules/products/components/drive-video-facade"
import { useState } from "react"

/**
 * Ad landing gallery: real product photos (first eager, rest lazy) +
 * click-to-play video only (Drive facade or direct mp4 with preload=none),
 * so the LP stays light for ad traffic.
 */
export default function LpGallery({
  images,
  title,
  driveVideoId,
  videoUrl,
  locale,
  watchLabel,
}: {
  images: { src: string; thumb: string }[]
  title: string
  driveVideoId?: string
  videoUrl?: string
  locale: "ar" | "fr" | "en"
  watchLabel: string
}) {
  const [selected, setSelected] = useState(0)
  const hasVideo = Boolean(driveVideoId || videoUrl)
  const videoIndex = images.length
  const showingVideo = hasVideo && selected === videoIndex
  const current = images[Math.min(selected, Math.max(0, images.length - 1))]

  return (
    <div>
      {showingVideo ? (
        driveVideoId ? (
          <DriveVideoFacade
            fileId={driveVideoId}
            alt={title}
            currentLocale={locale === "fr" ? "fr-FR" : locale === "en" ? "en-US" : "ar-MA"}
          />
        ) : (
          <video
            src={videoUrl}
            poster={images[0]?.src}
            controls
            playsInline
            preload="none"
            className="mx-auto aspect-[9/16] w-full max-w-[420px] rounded-3xl bg-black object-cover"
          />
        )
      ) : (
        current && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.src}
            alt={title}
            width={900}
            height={1125}
            fetchPriority={selected === 0 ? "high" : "auto"}
            loading={selected === 0 ? "eager" : "lazy"}
            className="aspect-[4/5] w-full rounded-3xl object-cover"
          />
        )
      )}
      {(images.length > 1 || hasVideo) && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={title}>
          {images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              role="tab"
              aria-selected={selected === i}
              onClick={() => setSelected(i)}
              className={`shrink-0 overflow-hidden rounded-2xl border-2 ${
                selected === i ? "border-[#ccff00]" : "border-transparent opacity-70"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.thumb}
                alt=""
                width={160}
                height={160}
                loading="lazy"
                className="aspect-square w-16 object-cover small:w-20"
              />
            </button>
          ))}
          {hasVideo && (
            <button
              type="button"
              role="tab"
              aria-selected={showingVideo}
              onClick={() => setSelected(videoIndex)}
              className={`flex aspect-square w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 bg-white/5 text-xs font-bold text-white small:w-20 ${
                showingVideo ? "border-[#ccff00]" : "border-transparent opacity-80"
              }`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ccff00] text-black">▶</span>
              {watchLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
