"use client"

import { cs, onListsChanged, readList, toggleList, type Snapshot } from "@lib/client-store"
import { useEffect, useState } from "react"

/** Heart (wishlist) + compare buttons overlaid on every product card. */
export default function CardExtras({
  item,
  currentLocale,
}: {
  item: Snapshot
  currentLocale?: string | null
}) {
  const s = cs(currentLocale)
  const [fav, setFav] = useState(false)
  const [cmp, setCmp] = useState(false)

  useEffect(() => {
    const sync = () => {
      setFav(readList("wishlist").some((p) => p.handle === item.handle))
      setCmp(readList("compare").some((p) => p.handle === item.handle))
    }
    sync()
    return onListsChanged(sync)
  }, [item.handle])

  const btn =
    "flex h-9 w-9 items-center justify-center rounded-full border text-base backdrop-blur transition hover:scale-110 active:scale-95"
  return (
    <div className="absolute top-2 end-2 z-10 flex flex-col gap-1.5">
      <button
        type="button"
        aria-label={fav ? s.removeFav : s.addFav}
        title={fav ? s.removeFav : s.addFav}
        onClick={(e) => {
          e.preventDefault()
          setFav(toggleList("wishlist", item))
        }}
        className={`${btn} ${fav ? "border-[#ff4d6d] bg-[#ff4d6d] text-white" : "border-[#30303a] bg-black/60 text-[#f2f2f2]"}`}
      >
        {fav ? "♥" : "♡"}
      </button>
      <button
        type="button"
        aria-label={s.compare}
        title={s.compare}
        onClick={(e) => {
          e.preventDefault()
          setCmp(toggleList("compare", item, 4))
        }}
        className={`${btn} ${cmp ? "border-[#ccff00] bg-[#ccff00] text-black" : "border-[#30303a] bg-black/60 text-[#f2f2f2]"}`}
      >
        ⇄
      </button>
    </div>
  )
}
