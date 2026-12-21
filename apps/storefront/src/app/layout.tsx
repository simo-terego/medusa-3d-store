import { getBaseURL } from "@lib/util/env"
import { getLocale } from "@lib/data/locale-actions"
import { isEnglish, isFrench } from "@lib/i18n"
import { Metadata } from "next"
import "styles/globals.css"
import PixelLoader from "@modules/pixels/pixel-loader"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function RootLayout(props: {
  children: React.ReactNode
}) {
  const locale = await getLocale()
  const french = isFrench(locale)
  const english = isEnglish(locale)
  return (
    <html
      lang={english ? "en" : french ? "fr" : "ar"}
      dir={french || english ? "ltr" : "rtl"}
      data-mode="light"
      suppressHydrationWarning
    >
      <head>
        {/* Apply saved theme before first paint (dark/light/auto):
            no dark flash, and checkout (no nav toggle) honours it too. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var m=localStorage.getItem('lamsa_theme')||'dark';var e=m==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):m;document.documentElement.dataset.theme=e;document.documentElement.style.colorScheme=e}catch(_){}",
          }}
        />
        <link rel="ucp" href="/.well-known/ucp" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="theme-color" content="#121216" />
      </head>
      <body>
        <PixelLoader />
        <main className="relative">{props.children}</main>
      </body>
    </html>
  )
}
