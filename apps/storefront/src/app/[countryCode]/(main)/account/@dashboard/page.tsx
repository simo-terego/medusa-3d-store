import { Metadata } from "next"
import { getLocale } from "@lib/data/locale-actions"
import { t } from "@lib/i18n"

import Overview from "@modules/account/components/overview"
import { notFound } from "next/navigation"
import { retrieveCustomer } from "@lib/data/customer"
import { listOrders } from "@lib/data/orders"

export async function generateMetadata(): Promise<Metadata> {
  const strings = t(await getLocale())
  return { title: `${strings.account} | ${strings.storeName}`, description: strings.account }
}

export default async function OverviewTemplate() {
  const customer = await retrieveCustomer().catch(() => null)
  const orders = (await listOrders().catch(() => null)) || null

  if (!customer) {
    notFound()
  }

  return <Overview customer={customer} orders={orders} />
}
