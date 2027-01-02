// Tables of Vender (CU-09, CU-07): the sale with its lines and the manual prices with who typed them.
import type { InvoiceType, PaymentMethodId, SaleUnit } from "@shared/sell/types";

export interface SellTables {
  sale: {
    id: string;
    // null: a sale loaded from paper, without time (RF-VE-05).
    sold_at: string | null;
    // The business day it belongs to: the real date of a paper sale.
    day: string;
    is_paper: 0 | 1;
    payment_method: PaymentMethodId;
    invoice_type: InvoiceType;
    // null: «Cliente de mostrador» (RF-VE-03); required on account (RF-VE-04).
    customer_id: string | null;
    // The surcharge (negative: discount) of the payment method when it was charged (RF-PR-11).
    surcharge_e2: number;
    // Rounded up to the multiple: what was charged (RF-PR-06).
    total_cents: number;
    // RF-VE-08: voided, when and why.
    voided_at: string | null;
    void_reason: string | null;
    // RF-VE-08: a paper one, voided on a later day: 0, its money was not given back. Null: nobody was asked, and it was.
    is_void_money_back: 0 | 1 | null;
    // RF-VE-19: who charged it; null: nobody knows (on paper, or from before it was kept).
    charged_by: string | null;
    // RF-VE-19: who loaded a paper sale, which does not say who sold.
    loaded_by: string | null;
    created_at: string;
  };
  sale_line: {
    id: string;
    sale_id: string;
    position: number;
    product_id: string;
    quantity_milli: number;
    // The unit price before the final rounding (RF-PR-01).
    unit_price_e4: number;
    // What the product cost when it was sold: the gross margin adds these (ADR-0039 §2).
    unit_cost_e4: number;
    // null with a manual price (RF-PR-05).
    markup_e2: number | null;
    is_manual_price: 0 | 1;
    // The supplier's last order discount applied with one tap (RF-PR-08).
    supplier_discount_e2: number | null;
    // The one unit_cost_e4 has: the supplier's usual one (RF-PR-14); null: a line from before it was kept.
    cost_discount_e2: number | null;
    // RF-VE-18: the unit the quantity and the prices are in, as the product's; null: as the list says.
    unit: SaleUnit | null;
    unit_content_milli: number | null;
  };
  // RF-PR-05, RF-PR-10: shown as the reference price in the product's next sales, with who typed it.
  manual_price: {
    id: string;
    product_id: string;
    sale_id: string;
    price_e4: number;
    user_id: string;
    created_at: string;
  };
}
