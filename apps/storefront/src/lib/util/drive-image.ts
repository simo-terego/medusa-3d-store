/**
 * Light Drive images: rewrite drive.google.com/thumbnail?id=..&sz=w1000
 * to the direct lh3 CDN URL at the exact width needed. Cards ask w500,
 * gallery thumbs w160, main stage w900 — never w1000 for a small card.
 * Fewer/smaller requests = no Google 429 quota broken images.
 */
export const driveImageUrl = (
  url?: string | null,
  width = 500
): string | undefined => {
  if (!url) return undefined
  const m = url.match(
    /(?:drive\.google\.com\/thumbnail\?id=|lh3\.googleusercontent\.com\/d\/)([A-Za-z0-9_-]+)/
  )
  if (m) return `https://lh3.googleusercontent.com/d/${m[1]}=w${width}`
  return url.replace(/([?&]sz=)w\d+/, `$1w${width}`)
}
