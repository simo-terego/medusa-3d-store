import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"
const L: any = {
  ar: { dir:"rtl", title:"COD — التأكيد", stage:"المرحلة", phone:"الهاتف", calls:"محاولات الاتصال", loyalty:"نقاط الولاء عند التوصيل", hint:"بدّل المرحلة واللغة من صفحة «COD — الطلبات والفلوس» في القائمة.", stages:{new:"جديد",calling:"كنعيطو",confirmed:"تأكد",ready_to_ship:"جاهز",dispatched:"تصيفط",delivered:"توصل",returned:"رجع",cancelled:"تلغى"} },
  fr: { dir:"ltr", title:"COD — Confirmation", stage:"Étape", phone:"Téléphone", calls:"Appels", loyalty:"Points fidélité à la livraison", hint:"Changez l'étape et la langue depuis la page COD du menu.", stages:{new:"Nouveau",calling:"Appels",confirmed:"Confirmé",ready_to_ship:"Prêt",dispatched:"Expédié",delivered:"Livré",returned:"Retour",cancelled:"Annulé"} },
  en: { dir:"ltr", title:"COD — Confirmation", stage:"Stage", phone:"Phone", calls:"Call attempts", loyalty:"Loyalty points on delivery", hint:"Change stage and language from the COD page in the menu.", stages:{new:"New",calling:"Calling",confirmed:"Confirmed",ready_to_ship:"Ready",dispatched:"Dispatched",delivered:"Delivered",returned:"Returned",cancelled:"Cancelled"} },
}
const CodOrderWidget = ({ data }: any) => {
  const lang = (typeof localStorage !== "undefined" && localStorage.getItem("cod_admin_lang")) || "ar"
  const t = L[lang] || L.ar
  return (
    <Container dir={t.dir}>
      <Heading level="h2">{t.title}</Heading>
      <Text>{t.stage}: {t.stages[data?.metadata?.cod_stage] || t.stages.new} · {t.phone}: {data?.metadata?.cod_phone || "-"} {data?.metadata?.cod_phone_risk && data.metadata.cod_phone_risk!=="ok" ? "⚠️ "+data.metadata.cod_phone_risk : ""}</Text>
      <Text>{t.calls}: {data?.metadata?.cod_call_attempts || 0} · {t.loyalty}: {data?.metadata?.cod_loyalty_points_on_delivery || 0}</Text>
      <Text size="small">{t.hint}</Text>
    </Container>
  )
}
export const config = defineWidgetConfig({ zone: "order.details.after" })
export default CodOrderWidget
