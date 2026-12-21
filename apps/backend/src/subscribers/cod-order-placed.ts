import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { Modules } from "@medusajs/framework/utils"
import { LOYALTY, normalizeMoroccanPhone } from "../lib/cod-config"
import { pushEvent, powerLog, recordWorkflow } from "../lib/node-power"

/**
 * COD confirmation pipeline (from cod): every new order starts at stage
 * "new" (to call/confirm by phone or WhatsApp), with phone-risk flag and
 * loyalty points it will earn on delivery (1 pt / 10 MAD). Stored in order
 * metadata so admin/staff can work the pipeline without extra tables.
 */
export default async function codOrderPlaced({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const started = Date.now()
  const steps: string[] = []
  const orderModule = container.resolve(Modules.ORDER)
  const order = await orderModule.retrieveOrder(data.id, {
    relations: ["shipping_address", "items"],
  })
  const phone = (order as any).shipping_address?.phone || ""
  const normalized = normalizeMoroccanPhone(phone)
  const total = Number((order as any).total || 0)
  await orderModule.updateOrders(data.id, {
    metadata: {
      ...((order as any).metadata || {}),
      cod_stage: "new",
      cod_phone: normalized || phone,
      cod_phone_risk: !normalized
        ? "invalid"
        : /(\d)\1{6,}/.test(normalized)
          ? "suspicious"
          : "ok",
      cod_loyalty_points_on_delivery: Math.floor(
        total / LOYALTY.earnMadPerPoint
      ),
      cod_confirmation: "call_or_whatsapp_before_shipping",
    },
  })
  steps.push("مهمة تأكيد COD تخلقات (مرحلة: جديد)")
  const risk = !normalized ? "invalid" : /(\d)\1{6,}/.test(normalized) ? "suspicious" : "ok"
  steps.push(`فحص مخاطر الهاتف: ${risk}`)
  steps.push("قالب واتساب التأكيد تجهّز في الانتظار (ما كيتصيفطش بلا إذن)")
  powerLog("whatsapp", "WhatsApp confirmation queued", `order ${data.id.slice(-6)}`)
  steps.push("حدث Pixel Purchase تسجّل (البيكسل طافي حتى النشر)")
  powerLog("pixel", "Purchase event logged", `total ${total} MAD`)
  steps.push(`نقاط الولاء عند التوصيل: ${Math.floor(total / LOYALTY.earnMadPerPoint)}`)
  recordWorkflow("order.placed → COD pipeline", steps, Date.now() - started, data.id)
  // Realtime: push anonymized order to the live feed (city + product only).
  pushEvent({
    type: "order",
    city: (order as any).shipping_address?.city || "",
    product_title:
      (order as any).items?.[0]?.title || (order as any).items?.[0]?.product_title || "",
  })
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
