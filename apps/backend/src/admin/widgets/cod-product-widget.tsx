import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"
const CodProductWidget = ({ data }: any) => {
  const photos = data?.images?.length || 0
  return (
    <Container dir="rtl">
      <Heading level="h2">COD — المورد والعمولة</Heading>
      <Text>الصور: {photos} {photos < 3 ? "⚠️ خاص بزاف ديال الصور (قل من 3)" : "✅"}</Text>
      <Text>الكلفة: {data?.metadata?.cost_mad ?? "-"} د.م. · العمولة: {data?.metadata?.commission_mad ?? data?.metadata?.commission ?? "-"} د.م. · المورد: {data?.metadata?.supplier || data?.metadata?.source || "-"}</Text>
    </Container>
  )
}
export const config = defineWidgetConfig({ zone: "product.details.after" })
export default CodProductWidget
