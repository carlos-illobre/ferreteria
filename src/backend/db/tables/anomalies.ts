// Tables of Anomalías (CU-03, RF-AN-02): what two of its one-tap ways leave for other screens to read.
export interface AnomaliesTables {
  // RF-CO-09, RF-PR-08: «Usar el precio de la factura»: the product's cost, in the terms of its list (with VAT when the
  // list has it), while its list price is still list_price_e4 and no later order brought another discount.
  invoice_cost: {
    product_id: string;
    cost_e4: number;
    list_price_e4: number;
    created_at: string;
    day: string;
  };
  // ADR-0039 §2: the ones another took the place of, for a sale written after its day.
  invoice_cost_change: AnomaliesTables["invoice_cost"];
  // RF-IN-05, RF-IN-13: «Volver a contar»: first among Inventario's suggestions until a count after asked_at.
  recount: {
    product_id: string;
    asked_at: string;
  };
}
