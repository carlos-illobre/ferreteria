// Tables of Ventas del día y caja (CU-10): returns, and the cash register's opening, close and counts.
import type { PaymentMethodId } from "@shared/sell/types";

export interface SalesTables {
  // RF-VE-08: some products of a sale come back, with a reason; the stock goes back with them.
  sale_return: {
    id: string;
    sale_id: string;
    reason: string;
    // What was given back to the customer.
    amount_cents: number;
    created_at: string;
    day: string;
  };
  sale_return_line: {
    return_id: string;
    sale_line_id: string;
    quantity_milli: number;
  };
  // RF-VE-13, RF-VE-09: one per business day, with who opened and who closed it (ADR-0023 §6).
  cash_register: {
    day: string;
    opened_at: string;
    opened_by: string;
    change_cents: number;
    closed_at: string | null;
    closed_by: string | null;
    // RF-VE-13: the sale that opened it by itself; null: a person did.
    opening_sale_id: string | null;
    // RF-VE-09: closed by itself, without counting: the last sale of the day, when it was really written and the sale of a later day that
    // did it. closed_at is only for who counts: with it, this is how it was before.
    auto_closed_at: string | null;
    auto_written_at: string | null;
    auto_closing_sale_id: string | null;
  };
  // RF-VE-09: what each method should have had when the cash register closed by itself.
  cash_expected: {
    day: string;
    payment_method: PaymentMethodId;
    expected_cents: number;
  };
  // RF-VE-09: what the close expected and what was counted, by payment method.
  cash_count: {
    day: string;
    payment_method: PaymentMethodId;
    expected_cents: number;
    counted_cents: number;
  };
  // RF-VE-17: the product a person picked for a text written on paper: only the text of the product, never who bought it.
  paper_text: {
    // Its likenessKey: the text with every letter and number, «torn 8 × 50».
    text: string;
    product_id: string;
    // How many times it was picked in a row.
    times: number;
    // The last business day it was picked or used.
    last_day: string;
  };
}
