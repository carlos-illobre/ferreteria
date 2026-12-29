// Tables of Clientes y cuenta corriente (CU-14): the debt is the account sales' lines, priced today
// (RF-CC-04); a payment pays the oldest purchases first (RF-CC-05).
import type { AccountPaymentMethod } from "@shared/customers/types";
import type { InvoiceType } from "@shared/sell/types";

export interface CustomersTables {
  customer: {
    id: string;
    name: string;
    description: string;
    logo_hash: string | null;
    invoice_type: InvoiceType;
    // Only with invoice A.
    cuit: string | null;
    can_use_account: 0 | 1;
    // RF-CC-06: no more account sales; the history stays.
    blocked_at: string | null;
    created_at: string;
  };
  account_payment: {
    id: string;
    customer_id: string;
    amount_cents: number;
    payment_method: AccountPaymentMethod;
    created_at: string;
    day: string;
  };
  // What a payment paid of each account sale. A settled sale leaves the debt (its price no longer moves);
  // one paid in part keeps what was paid (RF-CC-05).
  account_imputation: {
    payment_id: string;
    sale_id: string;
    amount_cents: number;
    is_settled: 0 | 1;
  };
  // RF-VE-08: what was given back of a payment when a sale it paid was voided or returned, the day it was.
  account_refund: {
    id: string;
    payment_id: string;
    sale_id: string;
    amount_cents: number;
    created_at: string;
    day: string;
  };
}
