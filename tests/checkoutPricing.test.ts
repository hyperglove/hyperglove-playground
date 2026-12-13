import { describe, expect, it } from "vitest";
import {
  calculateCheckout,
  calculateCheckoutTotal,
  calculateAnnualBillingCents,
  calculateSubtotalCents,
} from "../src/checkoutPricing.js";

describe("checkoutPricing", () => {
  it("computes exact subtotal across multiple line items", () => {
    const subtotal = calculateSubtotalCents([
      { sku: "plan-pro", unitPriceCents: 4900, quantity: 2 },
      { sku: "addon-audit", unitPriceCents: 1500, quantity: 1 },
    ]);
    expect(subtotal).toBe(11300);
  });

  it("applies percentage coupon and rounds tax to nearest cent", () => {
    const breakdown = calculateCheckout(
      [{ sku: "plan-team", unitPriceCents: 1000, quantity: 1 }],
      { coupons: [{ code: "WELCOME10", percentOff: 10 }], taxRatePercent: 8.25 }
    );
    expect(breakdown).toEqual({
      subtotalCents: 1000,
      discountCents: 100,
      taxCents: 74,
      totalCents: 974,
    });
  });

  it("returns exact total for a $1.00 zero-tax checkout", () => {
    const total = calculateCheckoutTotal(
      [{ sku: "usage-pack", unitPriceCents: 50, quantity: 2 }],
      { taxRatePercent: 0 }
    );
    expect(total).toBe(100);
  });

  it("caps combined discount at subtotal so total never goes negative", () => {
    const breakdown = calculateCheckout(
      [{ sku: "starter", unitPriceCents: 2000, quantity: 1 }],
      {
        coupons: [
          { code: "SAVE15", amountOffCents: 1500 },
          { code: "EXTRA10", amountOffCents: 1000 },
        ],
        taxRatePercent: 10,
      }
    );
    expect(breakdown.discountCents).toBe(2000);
    expect(breakdown.taxCents).toBe(0);
    expect(breakdown.totalCents).toBe(0);
  });

  it("rejects negative unit prices", () => {
    expect(() =>
      calculateSubtotalCents([{ sku: "bad-item", unitPriceCents: -100, quantity: 1 }])
    ).toThrow(RangeError);
  });

  it("applies default 20% annual billing discount", () => {
    // 10000 cents/mo * 12 = 120000 cents -> 20% off = 96000 cents
    expect(calculateAnnualBillingCents(10000)).toBe(96000);
  });

  it("rejects out-of-range annual discount percentage", () => {
    expect(() => calculateAnnualBillingCents(7900, 120)).toThrow(RangeError);
  });
});
