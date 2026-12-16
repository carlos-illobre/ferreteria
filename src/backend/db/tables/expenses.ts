// Tables of Costos fijos (CU-15, RF-RE-03): what it costs to keep the shop open, taxes included.
export interface ExpensesTables {
  fixed_cost: {
    id: string;
    // A name of fixed_cost_category when it was saved.
    category: string;
    name: string;
    amount_cents: number;
    // null: created by itself this month, waiting for a tap to confirm (ADR-0037 §2).
    paid_day: string | null;
    // «2026-12»: the month it belongs to.
    month: string;
    is_recurring: 0 | 1;
    // The recurring cost it was created from; unique with the month, so a month gets it once (ADR-0037 §2).
    recurring_from_id: string | null;
    // The name of the receipt read to fill it in.
    receipt_name: string | null;
    created_at: string;
  };
}
