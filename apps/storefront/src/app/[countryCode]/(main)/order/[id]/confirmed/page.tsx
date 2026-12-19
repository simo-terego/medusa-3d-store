import { retrieveOrder } from "@lib/data/orders"
import TrackEvent from "@modules/pixels/track-event"
import OrderCompletedTemplate from "@modules/order/templates/order-completed-template"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = {
  params: Promise<{ id: string }>
}
export const metadata: Metadata = {
  title: "Order Confirmed",
  description: "You purchase was successful",
}

export default async function OrderConfirmedPage(props: Props) {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    return notFound()
  }

  return (<><TrackEvent event="Purchase" value={order.total ?? undefined} orderId={String(order.display_id ?? order.id)} contentIds={(order.items||[]).map((i:any)=>i.product_id).filter(Boolean)} /><OrderCompletedTemplate order={order} /></>)
}
