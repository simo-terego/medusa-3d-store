"use client"

import { Container, clx } from "@modules/common/components/ui"
import Image from "next/image"
import React, { useState } from "react"

import PlaceholderImage from "@modules/common/icons/placeholder-image"
import { driveImageUrl } from "@lib/util/drive-image"

type ThumbnailProps = {
  thumbnail?: string | null
  images?: { url?: string }[] | null
  size?: "small" | "medium" | "large" | "full" | "square"
  isFeatured?: boolean
  className?: string
  alt?: string
  "data-testid"?: string
}

const Thumbnail: React.FC<ThumbnailProps> = ({
  thumbnail,
  images,
  size = "small",
  className,
  alt = "",
  "data-testid": dataTestid,
}) => {
  // Light card image (w500) + fallback chain: if one Drive photo fails
  // (quota/429), try the next real photo instead of a broken alt text.
  const candidates = [
    thumbnail,
    ...(images?.map((i) => i.url) ?? []),
  ].filter((u, i, a): u is string => !!u && a.indexOf(u) === i)
  const [idx, setIdx] = useState(0)
  const src = driveImageUrl(candidates[idx], size === "full" ? 500 : 300)

  return (
    <Container
      className={clx(
        "relative w-full overflow-hidden p-0 bg-[#1a1a20] shadow-elevation-card-rest rounded-large group-hover:shadow-elevation-card-hover transition-shadow ease-in-out duration-150",
        className,
        {
          // Compact card height (was 4/5, too tall/big)
          "aspect-[10/11]": size !== "square",
          "aspect-[1/1]": size === "square",
          "w-[180px]": size === "small",
          "w-[290px]": size === "medium",
          "w-[440px]": size === "large",
          "w-full": size === "full",
        }
      )}
      data-testid={dataTestid}
    >
      {src ? (
        <Image
          src={src}
          alt={alt ?? ""}
          className="absolute inset-0 object-cover object-top"
          draggable={false}
          quality={60}
          loading="lazy"
          sizes="(max-width: 512px) 45vw, (max-width: 1024px) 30vw, 260px"
          fill
          onError={() =>
            setIdx((i) => (i + 1 < candidates.length ? i + 1 : i))
          }
        />
      ) : (
        <div className="w-full h-full absolute inset-0 flex items-center justify-center">
          <PlaceholderImage size={size === "small" ? 16 : 24} />
        </div>
      )}
    </Container>
  )
}

export default Thumbnail
