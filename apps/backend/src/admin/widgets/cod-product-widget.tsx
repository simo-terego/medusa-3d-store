import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"
const L: any = {
  ar: { dir:"rtl", title:"COD — المورد والعمولة", photos:"الصور", need:"⚠️ خاص بزاف ديال الصور (قل من 3)", cost:"الكلفة", commission:"العمولة", supplier:"المورد" },
  fr: { dir:"ltr", title:"COD — Fournisseur et commission", photos:"Photos", need:"⚠️ il faut plus de photos (moins de 3)", cost:"Coût", commission:"Commission", supplier:"Fournisseur" },
  en: { dir:"ltr", title:"COD — Supplier & commission", photos:"Photos", need:"⚠️ needs more photos (under 3)", cost:"Cost", commission:"Commission", supplier:"Supplier" },
}
const CodProductWidget = ({ data }: any) => {
  const lang = (typeof localStorage !== "undefined" && localStorage.getItem("cod_admin_lang")) || "ar"
  const t = L[lang] || L.ar
  const cur = lang === "fr" ? "DH" : lang === "en" ? "MAD" : "د.م."
  const photos = data?.images?.length || 0
  return (
    <Container dir={t.dir}>
      <Heading level="h2">{t.title}</Heading>
      <Text>{t.photos}: {photos} {photos < 3 ? t.need : "✅"}</Text>
      <Text>{t.cost}: {data?.metadata?.cost_mad ?? "-"} {cur} · {t.commission}: {data?.metadata?.commission_mad ?? data?.metadata?.commission ?? "-"} {cur} · {t.supplier}: {data?.metadata?.supplier || data?.metadata?.source || "-"}</Text>
    </Container>
  )
}
export const config = defineWidgetConfig({ zone: "product.details.after" })
export default CodProductWidget
