// Tables of Facturas (CU-15, RF-CO-04): supplier invoices, the cost of the goods.
export interface InvoicesTables {
  supplier_invoice: {
    id: string;
    supplier_id: string;
    // Type and number as printed («A 0004-00018560»).
    number: string;
    total_cents: number;
    due_day: string;
    // null while unpaid.
    paid_day: string | null;
    // The receiving it came with; null when photographed in Facturas.
    receiving_id: string | null;
    created_at: string;
    day: string;
  };
}
