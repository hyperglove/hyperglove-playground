from decimal import Decimal
import pytest

from python.invoice_totals import (
    InvoiceLine,
    compute_annual_subtotal_cents,
    compute_invoice_totals,
)


def test_single_line_zero_tax() -> None:
    totals = compute_invoice_totals([InvoiceLine("Builder monthly", 7900, 1)])
    assert totals.subtotal_cents == 7900
    assert totals.credit_applied_cents == 0
    assert totals.tax_cents == 0
    assert totals.amount_due_cents == 7900


def test_multiple_lines_with_half_up_tax_rounding() -> None:
    totals = compute_invoice_totals(
        [
            InvoiceLine("Seat pack", 333, 1),
            InvoiceLine("Usage add-on", 100, 2),
        ],
        tax_rate_percent=Decimal("7.5"),
    )
    # 533 * 7.5% = 39.975 -> 40 cents
    assert totals.subtotal_cents == 533
    assert totals.tax_cents == 40
    assert totals.amount_due_cents == 573


def test_account_credit_reduces_taxable_base() -> None:
    totals = compute_invoice_totals(
        [InvoiceLine("Team plan", 10000, 1)],
        tax_rate_percent=10,
        account_credit_cents=2500,
    )
    assert totals.credit_applied_cents == 2500
    assert totals.tax_cents == 750
    assert totals.amount_due_cents == 8250


def test_excess_account_credit_caps_at_subtotal() -> None:
    totals = compute_invoice_totals(
        [InvoiceLine("Top-up", 1500, 1)],
        tax_rate_percent=20,
        account_credit_cents=5000,
    )
    assert totals.credit_applied_cents == 1500
    assert totals.tax_cents == 0
    assert totals.amount_due_cents == 0


def test_negative_credit_raises_value_error() -> None:
    with pytest.raises(ValueError, match="account_credit_cents"):
        compute_invoice_totals(
            [InvoiceLine("Builder", 7900, 1)],
            account_credit_cents=-1,
        )


def test_annual_billing_subtotal_applies_twenty_percent_discount() -> None:
    assert compute_annual_subtotal_cents(7900, annual_discount_percent=20) == 75840
