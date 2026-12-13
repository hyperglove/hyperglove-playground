from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from typing import Sequence


@dataclass(frozen=True)
class InvoiceLine:
    description: str
    unit_amount_cents: int
    quantity: int = 1


@dataclass(frozen=True)
class InvoiceTotals:
    subtotal_cents: int
    credit_applied_cents: int
    tax_cents: int
    amount_due_cents: int


def compute_invoice_totals(
    lines: Sequence[InvoiceLine],
    *,
    tax_rate_percent: Decimal | float | int = 0,
    account_credit_cents: int = 0,
) -> InvoiceTotals:
    """Compute integer-cent invoice totals with deterministic HALF_UP tax rounding."""
    if account_credit_cents < 0:
        raise ValueError("account_credit_cents must be non-negative")

    rate = Decimal(str(tax_rate_percent))
    if rate < Decimal("0") or rate > Decimal("100"):
        raise ValueError("tax_rate_percent must be between 0 and 100")

    subtotal = 0
    for line in lines:
        if line.unit_amount_cents < 0:
            raise ValueError(f"negative unit_amount_cents on {line.description!r}")
        if line.quantity < 0:
            raise ValueError(f"negative quantity on {line.description!r}")
        subtotal += line.unit_amount_cents * line.quantity

    credit_applied = min(subtotal, account_credit_cents)
    taxable = subtotal - credit_applied
    tax_exact = (Decimal(taxable) * rate) / Decimal("100")
    tax_cents = int(tax_exact.quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    amount_due = taxable + tax_cents

    return InvoiceTotals(
        subtotal_cents=subtotal,
        credit_applied_cents=credit_applied,
        tax_cents=tax_cents,
        amount_due_cents=amount_due,
    )


def compute_annual_subtotal_cents(
    monthly_amount_cents: int,
    *,
    annual_discount_percent: Decimal | float | int = 20,
) -> int:
    """Compute 12-month subtotal after applying an annual billing discount."""
    if monthly_amount_cents < 0:
        raise ValueError("monthly_amount_cents must be non-negative")
    rate = Decimal(str(annual_discount_percent))
    if rate < Decimal("0") or rate > Decimal("100"):
        raise ValueError("annual_discount_percent must be between 0 and 100")
    full_year = monthly_amount_cents * 12
    discount = int(
        ((Decimal(full_year) * rate) / Decimal("100")).quantize(
            Decimal("1"), rounding=ROUND_HALF_UP
        )
    )
    return full_year - discount
