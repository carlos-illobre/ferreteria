// Tables of Pedidos (CU-12): orders to suppliers, numbered P-0045 (ADR-0022 §5), and their lines.
import type { OrderStatus } from "@shared/orders/types";

export interface OrdersTables {
  purchase_order: {
    id: string;
    // From the «order» counter.
    number: number;
    supplier_id: string;
    status: OrderStatus;
    // RF-CO-05: one % for the whole order.
    discount_e2: number;
    created_at: string;
    created_day: string;
    sent_day: string | null;
    // RF-CO-01: when the goods are expected; past it, the order is late (RF-CO-06).
    expected_day: string | null;
    received_day: string | null;
    cancelled_day: string | null;
    // Once sent: the total without VAT and the number of lines as they were then.
    sent_total_cents: number | null;
    sent_line_count: number | null;
  };
  purchase_order_line: {
    id: string;
    order_id: string;
    position: number;
    product_id: string;
    // The list price and offer when it was added, fixed when the order is sent (RF-LP-16).
    list_price_e4: number;
    offer_price_e4: number | null;
    // The VAT terms of that price, fixed with it (ADR-0065); null: a line from before they were kept.
    is_list_with_vat: 0 | 1 | null;
    vat_rate_e2: number | null;
    quantity_milli: number;
    // RF-CO-05: its own discount; null takes the order's.
    discount_e2: number | null;
    // Added by each receiving (RF-CO-07).
    received_milli: number;
  };
}
