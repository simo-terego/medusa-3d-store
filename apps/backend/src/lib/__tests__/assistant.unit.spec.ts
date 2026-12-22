import { describe, expect, it } from "@jest/globals"
import { askAssistant, normalizeText, type Snapshot } from "../assistant"

const NOW = "2026-12-22T12:00:00.000Z" // 13:00 Casablanca
const hoursAgo = (h: number) =>
  new Date(new Date(NOW).getTime() - h * 3600000).toISOString()

const snap: Snapshot = {
  now: NOW,
  products: [
    {
      id: "prod_1", title: "قميص صيفي", handle: "chemise", status: "published",
      price_mad: 199, profit_mad: 60, stock: 3,
      variants: [{ id: "var_1", title: "M", manage_inventory: true, price_mad: 199, stock: 3 }],
    },
    {
      id: "prod_2", title: "سروال جينز", handle: "jean", status: "published",
      price_mad: 299, profit_mad: 90, stock: 40,
      variants: [{ id: "var_2", title: "32", manage_inventory: true, price_mad: 299, stock: 40 }],
    },
  ],
  orders: [
    {
      id: "ord_1", display_id: 11, stage: "delivered", total: 199,
      created_at: hoursAgo(3), stage_updated_at: hoursAgo(1),
      name: "فاطمة", phone: "0612345678", city: "الدار البيضاء",
      items: [{ product_id: "prod_1", title: "قميص صيفي", quantity: 1, unit_price: 199 }],
    },
    {
      id: "ord_2", display_id: 12, stage: "new", total: 299,
      created_at: hoursAgo(5), stage_updated_at: hoursAgo(5),
      name: "يوسف", phone: "0698765432", city: "الرباط",
      items: [{ product_id: "prod_2", title: "سروال جينز", quantity: 1, unit_price: 299 }],
    },
    {
      id: "ord_3", display_id: 13, stage: "confirmed", total: 398,
      created_at: hoursAgo(2), stage_updated_at: hoursAgo(1),
      name: "فاطمة", phone: "0612345678", city: "الدار البيضاء",
      items: [{ product_id: "prod_1", title: "قميص صيفي", quantity: 2, unit_price: 199 }],
    },
  ],
  abandoned_carts: [
    { id: "cart_1", name: "سارة", phone: "0655555555", items_label: "قميص صيفي ×1", subtotal: 199, created_at: hoursAgo(4) },
  ],
  cash: { delivered_cash: 199, versed: 100, balance_due: 99, in_transit: 398 },
}

describe("LAMSA assistant intent engine", () => {
  it("normalizes Arabic variants for matching", () => {
    expect(normalizeText("الأرباح المؤكدة")).toBe("الارباح الموكده")
  })

  it("answers profit today in Darija with real numbers", () => {
    const r = askAssistant(snap, "شحال ربحنا اليوم؟")
    expect(r.intent).toBe("profit")
    expect(r.lang).toBe("ar")
    expect(r.facts.earned).toBe(60)
    expect(r.facts.pending).toBe(120)
    expect(r.text).toContain("60")
    expect(r.proposed_actions).toHaveLength(0)
  })

  it("answers profit this week in French", () => {
    const r = askAssistant(snap, "Combien on a gagné cette semaine ?")
    expect(r.intent).toBe("profit")
    expect(r.lang).toBe("fr")
    expect(r.facts.earned).toBe(60)
  })

  it("finds the top product and low stock", () => {
    const top = askAssistant(snap, "شنو أكثر منتج كيتباع؟")
    expect(top.intent).toBe("top_product")
    expect(top.facts.top[0].title).toBe("قميص صيفي")
    expect(top.facts.top[0].units).toBe(3)
    const low = askAssistant(snap, "شنو قرب يسالي الستوك؟")
    expect(low.intent).toBe("low_stock")
    expect(low.facts.low_stock).toHaveLength(1)
    expect(low.facts.low_stock[0].title).toBe("قميص صيفي")
  })

  it("counts unconfirmed orders and builds a today plan", () => {
    const r = askAssistant(snap, "شحال طلبات جديدة غير مؤكدة؟")
    expect(r.intent).toBe("orders_status")
    expect(r.facts.unconfirmed).toBe(1)
    expect(r.facts.unconfirmed_stale_2h).toBe(1)
    const plan = askAssistant(snap, "اقترح شنو ندير اليوم")
    expect(plan.intent).toBe("today_plan")
    expect(plan.facts.stale).toBe(1)
    expect(plan.text).toContain("1.")
  })

  it("searches a customer by phone and a product by name", () => {
    const byPhone = askAssistant(snap, "قلب على 0612345678")
    expect(byPhone.intent).toBe("search_customer")
    expect(byPhone.facts.orders).toBe(2)
    expect(byPhone.facts.spent).toBe(199)
    const byName = askAssistant(snap, "قلب على سروال")
    expect(byName.intent).toBe("search")
    expect(byName.text).toContain("سروال جينز")
  })

  it("only proposes writes, never executes them in the engine", () => {
    const stock = askAssistant(snap, "بدل ستوك قميص صيفي ل 20")
    expect(stock.intent).toBe("set_stock")
    expect(stock.proposed_actions).toHaveLength(1)
    expect(stock.proposed_actions[0].payload).toMatchObject({ variant_id: "var_1", quantity: 20, previous: 3 })

    const price = askAssistant(snap, "بدل ثمن سروال جينز ل 249")
    expect(price.intent).toBe("set_price")
    expect(price.proposed_actions[0].payload).toMatchObject({ variant_id: "var_2", amount: 249, previous: 299 })

    const draft = askAssistant(snap, "زيد منتج مسودة سميتو فستان أحمر بثمن 349")
    expect(draft.intent).toBe("create_draft_product")
    expect(draft.proposed_actions[0].payload).toMatchObject({ title: "فستان أحمر", price_mad: 349 })
  })

  it("a price question is a read, not a write proposal", () => {
    const r = askAssistant(snap, "شحال ثمن قميص صيفي؟")
    expect(r.proposed_actions).toHaveLength(0)
    expect(r.text).toContain("199")
  })

  it("unknown questions fall back to help with suggestions", () => {
    const r = askAssistant(snap, "شنو هو الطقس غدا؟")
    expect(r.intent).toBe("unknown")
    expect(r.facts.suggestions.length).toBeGreaterThan(0)
  })
})
