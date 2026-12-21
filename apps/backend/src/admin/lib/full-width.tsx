import type React from "react"

// LAMSA admin pages use the full available width (Simo, 2026-12-21):
// no narrow centered column, comfortable padding, tablet/mobile stacking.
export const fullRoot: React.CSSProperties = {
  display: "grid",
  gap: 16,
  width: "100%",
  minWidth: 0,
}

export const responsiveGrid = (min: number): React.CSSProperties => ({
  display: "grid",
  gap: 12,
  gridTemplateColumns: `repeat(auto-fit,minmax(min(${min}px,100%),1fr))`,
})

const CSS = `
main:has(.lamsa-full) > div {
  max-width: none !important;
  width: 100% !important;
  padding-inline: clamp(10px, 2vw, 28px) !important;
  padding-block: 16px !important;
}
.lamsa-full { width: 100%; min-width: 0; }
.lamsa-full *, .lamsa-full *::before, .lamsa-full *::after {
  box-sizing: border-box;
  min-width: 0;
}
.lamsa-full img, .lamsa-full input, .lamsa-full select, .lamsa-full textarea {
  max-width: 100%;
}
.lamsa-full button, .lamsa-full select { min-height: 40px; }
.lamsa-full button:focus-visible, .lamsa-full a:focus-visible,
.lamsa-full input:focus-visible, .lamsa-full select:focus-visible,
.lamsa-full textarea:focus-visible { outline: 2px solid #8fb300; outline-offset: 2px; }
/* Volt text is unreadable on the light admin theme: darken it there
   (Medusa admin marks dark mode with a .dark class on <html>). */
html:not(.dark) .lamsa-full [style*="color: rgb(204, 255, 0)"] { color: #5a7300 !important; }
html:not(.dark) .lamsa-full [style*="color:#ccff00"] { color: #5a7300 !important; }
.lamsa-hero { padding: clamp(18px, 3vw, 30px) clamp(16px, 3vw, 34px) !important; }
.lamsa-hero-title { font-size: clamp(24px, 3vw, 34px) !important; }
.lamsa-stage-row {
  display: grid;
  grid-template-columns: 120px 1fr 48px;
  gap: 12px;
  align-items: center;
}
@media (max-width: 1100px) {
  .lamsa-stage-row { grid-template-columns: 96px 1fr 40px; }
}
@media (max-width: 640px) {
  main:has(.lamsa-full) > div { padding-inline: 10px !important; padding-block: 10px !important; }
  .lamsa-stage-row { grid-template-columns: 72px 1fr 34px; gap: 8px; }
  .lamsa-full button { min-height: 42px; }
}
`

export const FullWidthStyle = () => <style>{CSS}</style>
