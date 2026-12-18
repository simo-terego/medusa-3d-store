"use client"

import { useState } from "react"

import { t } from "@lib/i18n"

/**
 * Google Drive video facade (Stock Dyali supplier videos).
 * Performance rule: nothing from Drive loads until the shopper clicks play.
 * Before the click we only show the Drive thumbnail image; on click we swap
 * in the Drive /preview player (Google transcodes + streams, zero bandwidth
 * or storage on our server). Video file id comes from product metadata
 * `drive_video_id`.
 */
export default function DriveVideoFacade({
  fileId,
  alt,
  currentLocale,
}: {
  fileId: string
  alt: string
  currentLocale?: string | null
}) {
  const strings = t(currentLocale)
  const [playing, setPlaying] = useState(false)
  const safeId = encodeURIComponent(fileId)

  if (playing) {
    return (
      <div className="relative w-full max-w-[420px] mx-auto aspect-[9/16] rounded-2xl overflow-hidden bg-black">
        <iframe
          src={`https://drive.google.com/file/d/${safeId}/preview`}
          title={alt}
          allow="autoplay; fullscreen"
          allowFullScreen
          loading="lazy"
          className="absolute inset-0 w-full h-full border-0"
          data-testid="drive-video-player"
        />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="relative block w-full max-w-[420px] mx-auto aspect-[9/16] rounded-2xl overflow-hidden bg-[#1a1a20] group"
      data-testid="drive-video-facade"
      aria-label={strings.watchVideo}
    >
      {/* Plain img: Drive thumbnail redirects to lh3.googleusercontent.com;
          no next/image optimisation needed for a click-to-play facade. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://drive.google.com/thumbnail?id=${safeId}&sz=w800`}
        alt={alt}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
      />
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-3">
        <span className="flex items-center justify-center w-16 h-16 rounded-full bg-[#ccff00] text-black text-2xl shadow-[0_0_30px_rgba(204,255,0,0.45)]">
          ▶
        </span>
        <span className="px-4 py-2 rounded-full bg-black/70 text-[#f2f2f2] font-bold">
          {strings.watchVideo}
        </span>
      </span>
    </button>
  )
}
