"use client"

import { MagnifyingGlass } from "@medusajs/icons"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import useToggleState from "@lib/hooks/use-toggle-state"
import { liveFetch, type LiveProduct } from "@lib/live-client"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SearchDrawer from "./drawer"
import { t } from "@lib/i18n"

/**
 * Instant search powered by the Node backend fuzzy index
 * (/store/search/instant): Arabic/French/English, typo tolerant, ~ms.
 */
const SearchPanel = ({
  onNavigate,
  currentLocale,
}: {
  onNavigate: () => void
  currentLocale?: string | null
}) => {
  const strings = t(currentLocale)
  const [input, setInput] = useState("")
  const [results, setResults] = useState<LiveProduct[]>([])
  const [meta, setMeta] = useState<{ total: number; took_ms: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const seq = useRef(0)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onChange = (value: string) => {
    setInput(value)
    window.clearTimeout(timer.current)
    if (!value.trim()) {
      setResults([])
      setMeta(null)
      return
    }
    setLoading(true)
    timer.current = window.setTimeout(async () => {
      const my = ++seq.current
      try {
        const r = await liveFetch(
          `/store/search/instant?q=${encodeURIComponent(value.trim())}&limit=10`
        )
        if (my !== seq.current) return
        setResults(r.results || [])
        setMeta({ total: r.total || 0, took_ms: r.took_ms || 0 })
      } catch {
        if (my === seq.current) setResults([])
      } finally {
        if (my === seq.current) setLoading(false)
      }
    }, 180)
  }

  return (
    <>
      <div className="flex items-center gap-x-3 border-b border-ui-border-base px-4">
        <MagnifyingGlass className="shrink-0 text-ui-fg-muted" />
        <input
          type="search"
          value={input}
          onChange={(e) => onChange(e.target.value)}
          placeholder={strings.searchProducts}
          aria-label={strings.searchProducts}
          autoFocus
          className="txt-medium w-full bg-transparent py-4 text-ui-fg-base outline-none placeholder:text-ui-fg-muted"
          data-testid="search-input"
        />
        <span className="shrink-0 rounded-full bg-[#ccff00] px-2 py-0.5 text-[11px] font-black text-black">
          ⚡ {strings.searchFast}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {!input.trim() ? (
          <p className="px-4 py-6 text-center text-ui-fg-muted">{strings.searchStart}</p>
        ) : loading && !results.length ? (
          <p className="px-4 py-6 text-center text-ui-fg-muted">{strings.searching}</p>
        ) : results.length ? (
          <>
            {meta && (
              <p className="px-4 pt-3 text-xs text-ui-fg-muted">
                {meta.total} {strings.resultsIn} {meta.took_ms}ms
              </p>
            )}
            <ul className="py-2" data-testid="search-results">
              {results.map((p) => (
                <li key={p.id}>
                  <LocalizedClientLink
                    href={`/products/${p.handle}`}
                    onClick={onNavigate}
                    className="flex items-center gap-3 px-4 py-2 transition-colors hover:bg-[#22222a]"
                  >
                    {p.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.thumbnail} alt={p.title} loading="lazy" className="h-14 w-12 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="h-14 w-12 shrink-0 rounded-lg bg-[#22222a]" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[#f2f2f2]">{p.title}</span>
                      {p.free_shipping && (
                        <span className="text-xs font-semibold text-[#ccff00]">{strings.freeShippingIncluded}</span>
                      )}
                    </span>
                    {p.price_mad != null && (
                      <span className="shrink-0 font-black text-[#ccff00]">
                        {p.price_mad.toLocaleString("fr-MA")} {strings.currencyMad}
                      </span>
                    )}
                  </LocalizedClientLink>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="px-4 py-6 text-center text-ui-fg-subtle">
            {strings.noResults} &quot;{input}&quot;
          </p>
        )}
      </div>
    </>
  )
}

const Search = ({ currentLocale }: { currentLocale?: string | null }) => {
  const strings = t(currentLocale)
  const { state: isOpen, open, close } = useToggleState()
  const { countryCode } = useParams<{ countryCode: string }>()

  return (
    <>
      <Link
        href={`/${countryCode}/search`}
        onClick={(event) => {
          event.preventDefault()
          open()
        }}
        aria-label={strings.searchProducts}
        className="flex items-center hover:text-ui-fg-base"
        data-testid="nav-search-button"
      >
        <MagnifyingGlass />
      </Link>

      <SearchDrawer isOpen={isOpen} close={close} title={strings.search} closeLabel={strings.closeLabel}>
        <SearchPanel onNavigate={close} currentLocale={currentLocale} />
      </SearchDrawer>
    </>
  )
}

export default Search
