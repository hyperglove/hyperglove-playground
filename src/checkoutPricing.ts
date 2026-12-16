export interface LineItem {
  sku: string;
  unitPriceCents: number;
  quantity: number;
}

export interface Coupon {
  code: string;
  percentOff?: number;
  amountOffCents?: number;
}

export interface CheckoutBreakdown {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

export function calculateSubtotalCents(items: readonly LineItem[]): number {
  let subtotal = 0;
  for (const item of items) {
    if (!Number.isInteger(item.unitPriceCents) || item.unitPriceCents < 0) {
      throw new RangeError(`Invalid unitPriceCents for ${item.sku}`);
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 0) {
      throw new RangeError(`Invalid quantity for ${item.sku}`);
    }
    subtotal += item.unitPriceCents * item.quantity;
  }
  return subtotal;
}

export function calculateDiscountCents(
  subtotalCents: number,
  coupons: readonly Coupon[] = []
): number {
  let totalDiscount = 0;
  for (const coupon of coupons) {
    if (coupon.percentOff !== undefined) {
      if (coupon.percentOff < 0 || coupon.percentOff > 100) {
        throw new RangeError(`Invalid percentOff for coupon ${coupon.code}`);
      }
      totalDiscount += Math.round((subtotalCents * coupon.percentOff) / 100);
    }
    if (coupon.amountOffCents !== undefined) {
      if (!Number.isInteger(coupon.amountOffCents) || coupon.amountOffCents < 0) {
        throw new RangeError(`Invalid amountOffCents for coupon ${coupon.code}`);
      }
      totalDiscount += coupon.amountOffCents;
    }
  }
  return Math.min(subtotalCents, totalDiscount);
}

export function calculateCheckout(
  items: readonly LineItem[],
  options: { coupons?: readonly Coupon[]; taxRatePercent?: number } = {}
): CheckoutBreakdown {
  const taxRatePercent = options.taxRatePercent ?? 0;
  if (taxRatePercent < 0 || taxRatePercent > 100) {
    throw new RangeError("taxRatePercent must be between 0 and 100");
  }

  const subtotalCents = calculateSubtotalCents(items);
  const discountCents = calculateDiscountCents(subtotalCents, options.coupons);
  const taxableCents = subtotalCents - discountCents;
  const taxCents = Math.round((taxableCents * taxRatePercent) / 100);
  const totalCents = taxableCents + taxCents;

  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents,
  };
}

export function calculateCheckoutTotal(
  items: readonly LineItem[],
  options: { coupons?: readonly Coupon[]; taxRatePercent?: number } = {}
): number {
  return calculateCheckout(items, options).totalCents;
}

export function calculateAnnualBillingCents(
  monthlyPriceCents: number,
  annualDiscountPercent = 20
): number {
  if (!Number.isInteger(monthlyPriceCents) || monthlyPriceCents < 0) {
    throw new RangeError("monthlyPriceCents must be a non-negative integer");
  }
  if (annualDiscountPercent < 0 || annualDiscountPercent > 100) {
    throw new RangeError("annualDiscountPercent must be between 0 and 100");
  }
  const fullYearCents = monthlyPriceCents * 12;
  const discountCents = Math.round((fullYearCents * annualDiscountPercent) / 100);
  return fullYearCents - discountCents;
}
