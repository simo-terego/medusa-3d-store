import { describe, expect, it } from "@jest/globals"
import {
  rankConfirmationQueue,
  renderTemplate,
  sanitizeRecoveryConfig,
  scoreConfirmation,
} from "../cod-growth"

const NOW = new Date("2026-12-21T12:00:00Z").getTime()
const hoursAgo = (h: number) => new Date(NOW - h * 3600000).toISOString()

describe("smart confirmation queue", () => {
  it("ranks a fresh loyal small order above an old suspicious refused one", () => {
    const q = rankConfirmationQueue(
      [
        {
          stage: "calling",
          created_at: hoursAgo(72),
          call_attempts: 4,
          call_outcome: "refused",
          phone: "0611111111",
          phone_risk: "suspicious",
          total: 1200,
          city: "الدار البيضاء",
          item_units: 5,
          phone_history: { orders: 3, delivered: 0, cancelled: 2, returned: 0 },
          city_history: { orders: 10, confirmed_or_delivered: 2 },
        },
        {
          stage: "new",
          created_at: hoursAgo(0.5),
          call_attempts: 0,
          phone: "0612345678",
          phone_risk: "ok",
          total: 199,
          city: "الرباط",
          address: "زنقة 1",
          quartier: "أكدال",
          item_units: 2,
          phone_history: { orders: 2, delivered: 1 },
          city_history: { orders: 10, confirmed_or_delivered: 8 },
        },
        { stage: "confirmed", created_at: hoursAgo(1), total: 100 },
      ],
      NOW
    )
    expect(q).toHaveLength(2) // confirmed order is not in the queue
    expect(q[0].confirm_rank).toBe(1)
    expect(q[0].confirm_band).toBe("high")
    expect(q[0].confirm_score).toBeGreaterThan(q[1].confirm_score)
    expect(q[1].confirm_band).toBe("low")
    expect(q[0].confirm_reasons.length).toBeGreaterThan(0)
    expect(q[0].confirm_reasons[0].ar).toBeTruthy()
    expect(q[0].expected_value_mad).toBeGreaterThan(0)
  })

  it("clamps score to 0-100 and explains phone risk", () => {
    const s = scoreConfirmation(
      { created_at: hoursAgo(200), phone: "", phone_risk: "invalid", total: 0 },
      NOW
    )
    expect(s.score).toBeGreaterThanOrEqual(0)
    expect(s.score).toBeLessThanOrEqual(100)
    expect(s.reasons.some((r) => r.code === "no_phone")).toBe(true)
  })
})

describe("templates + recovery config", () => {
  it("renders placeholders and keeps unknown ones", () => {
    expect(
      renderTemplate("سلام {name} #{id} {code} {link} {unknown}", {
        name: "سلمى",
        id: 42,
        code: "LAMSA20",
        link: "https://x/ma/cart/resume/cart_1?promo=LAMSA20",
      })
    ).toContain("LAMSA20")
  })

  it("sanitizes recovery config", () => {
    expect(sanitizeRecoveryConfig({ code: "lamsa 20!", type: "fixed", value: 9999 })).toEqual({
      code: "LAMSA20",
      type: "fixed",
      value: 200,
      enabled: true,
    })
    expect(sanitizeRecoveryConfig({ type: "percentage", value: 5 }).value).toBe(5)
    expect(sanitizeRecoveryConfig(null).code).toBe("LAMSA20")
  })
})
