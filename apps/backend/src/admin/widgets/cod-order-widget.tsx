import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"
const STAGE_AR: Record<string,string> = { new:"جديد", calling:"كنعيطو", confirmed:"تأكد", ready_to_ship:"جاهز", dispatched:"تصيفط", delivered:"توصل", returned:"رجع", cancelled:"تلغى" }
const CodOrderWidget = ({ data }: any) => (
  <Container dir="rtl">
    <Heading level="h2">COD — التأكيد</Heading>
    <Text>المرحلة: {STAGE_AR[data?.metadata?.cod_stage] || "جديد"} · الهاتف: {data?.metadata?.cod_phone || "-"} {data?.metadata?.cod_phone_risk && data.metadata.cod_phone_risk!=="ok" ? "⚠️ "+data.metadata.cod_phone_risk : ""}</Text>
    <Text>محاولات الاتصال: {data?.metadata?.cod_call_attempts || 0} · نقاط الولاء عند التوصيل: {data?.metadata?.cod_loyalty_points_on_delivery || 0}</Text>
    <Text size="small">بدّل المرحلة من صفحة «COD — الطلبات والفلوس» في القائمة.</Text>
  </Container>
)
export const config = defineWidgetConfig({ zone: "order.details.after" })
export default CodOrderWidget
