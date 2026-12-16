// Tables of Recepción (CU-13): a delivery note read from a photo, linked to the open order (RF-CO-07).
export interface ReceiveTables {
  receiving: {
    id: string;
    supplier_id: string;
    // null: received without an order.
    order_id: string | null;
    // As printed on the delivery note.
    number: string;
    note_day: string;
    created_at: string;
    day: string;
  };
  receiving_line: {
    id: string;
    receiving_id: string;
    position: number;
    // A listed product, or the provisional one made from this line (RF-CO-08).
    product_id: string;
    // The line as read from the photo.
    read_text: string;
    quantity_milli: number;
    // The stock adds quantity × units per pack (RF-IN-09).
    units_per_pack: number;
    // The price on the delivery note or invoice, without VAT (RF-CO-09).
    unit_price_e4: number;
  };
}
