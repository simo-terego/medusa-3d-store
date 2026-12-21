"use client"

import { cs, onListsChanged, readList, removeFromList, type Snapshot } from "@lib/client-store"
import { whatsappLink } from "@lib/cod"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useEffect, useState } from "react"

/** Wishlist page: browser-saved favourites, no account needed. */
export default function WishlistPage() {
  const [items, setItems] = useState<Snapshot[]>([])
  const [locale, setLocale] = useState("ar")
  useEffect(() => {
    setLocale(document.documentElement.lang || "ar")
    const sync = () => setItems(readList("wishlist"))
    sync()
    return onListsChanged(sync)
  }, [])
  const s = cs(locale)
  return (
    <div className="content-container py-10" data-testid="wishlist-page">
      <h1 className="text-3xl font-black text-[#f2f2f2]">♡ {s.wishlist} ({items.length})</h1>
      {!items.length ? (
        <div className="mt-8 rounded-3xl border border-[#30303a] bg-[#1a1a20] p-8 text-center">
          <div className="text-5xl">♡</div>
          <p className="mx-auto mt-3 max-w-md text-[#a7a7b3]">{s.wishlistEmpty}</p>
          <LocalizedClientLink
            href="/store"
            className="mt-5 inline-flex rounded-full bg-[#ccff00] px-6 py-3 font-black text-black"
          >
            {s.view}
          </LocalizedClientLink>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 small:grid-cols-4">
          {items.map((p) => (
            <li key={p.handle} className="rounded-2xl border border-[#30303a] bg-[#1a1a20] p-2">
              <LocalizedClientLink href={`/products/${p.handle}`}>
                {p.thumbnail && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.thumbnail} alt={p.title} loading="lazy" className="aspect-[4/5] w-full rounded-xl object-cover" />
                )}
                <div className="mt-2 line-clamp-2 min-h-10 text-sm font-bold text-[#f2f2f2]">{p.title}</div>
                <div className="font-black text-[#ccff00]">{p.price}</div>
              </LocalizedClientLink>
              <a
                href={whatsappLink(`${p.title} — ${p.price}`)}
                target="_blank"
                rel="noreferrer"
                className="cj-btn cj-btn-wa mt-2 flex h-9 items-center justify-center rounded-md bg-[#ccff00] text-sm font-black text-black"
              >
                WhatsApp
              </a>
              <button
                onClick={() => removeFromList("wishlist", p.handle)}
                className="mt-1.5 w-full text-xs font-bold text-[#a7a7b3] hover:text-[#ff4d6d]"
              >
                {s.remove}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
