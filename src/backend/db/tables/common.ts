// Tables every feature uses (plan B2): suppliers, products and their codes, the stock ledger, anomalies,
// parameters, files and counters. Units in the column names (ADR-0023); booleans as 0/1 (ADR-0022 §3).
import type { AnomalyType } from "@shared/anomalies/types";
import type { ProductStatus } from "@shared/catalog/types";
import type { SaleUnit } from "@shared/sell/types";

export type StockMovementKind = "sale" | "return" | "receiving" | "count" | "writeOff" | "link";
export type WriteOffReason = "breakage" | "expired" | "ownUse" | "other";
export type FileKind = "productPhoto" | "productThumb" | "logo" | "document" | "shot" | "sheet";

export interface CommonTables {
  // Declared by the parser that reads its list (RF-LP-03).
  supplier: {
    id: string;
    name: string;
    created_at: string;
  };
  // One per row of a supplier's list (RF-LP-09: the same article of two suppliers is two products), or a
  // provisional one made from a delivery note (RF-CO-08), linked to the listed one when a list brings it.
  product: {
    id: string;
    supplier_id: string;
    // The supplier's code; null for a provisional product.
    code: string | null;
    name: string;
    brand: string | null;
    presentation: string | null;
    // Name, brand, code and presentation in lower case without accents (ADR-0022 §4).
    search_text: string;
    // Bought by the box, sold by the unit (RF-IN-09).
    units_per_pack: number | null;
    // null: a provisional product read without a price (RF-PR-08).
    list_price_e4: number | null;
    is_list_with_vat: 0 | 1;
    vat_rate_e2: number;
    supplier_price_e4: number | null;
    // The quantity discount as the list writes it (RF-LP-13).
    quantity_note: string | null;
    offer_price_e4: number | null;
    offer_until_day: string | null;
    unit: SaleUnit | null;
    // Its own sale step; null takes the unit's from Administración (RF-VE-07).
    sale_step_milli: number | null;
    status: ProductStatus;
    // The balance of the ledger; it means something only once counted (RF-IN-02).
    stock_milli: number;
    is_counted: 0 | 1;
    location: string | null;
    min_stock_milli: number | null;
    // The markup of its last sale, preselected in the next one (RF-PR-02).
    last_markup_e2: number | null;
    photo_hash: string | null;
    thumb_hash: string | null;
    // The sheet of the supplier's file it comes from.
    list_sheet: string | null;
    // A provisional product once linked: the device drops it from its catalog (ADR-0029 §2).
    linked_product_id: string | null;
    // The catalog counter when the row last changed (ADR-0029 §2).
    catalog_version: number;
    created_at: string;
  };
  // From the list, or associated by scanning it (RF-VE-10).
  product_barcode: {
    code: string;
    product_id: string;
    is_from_list: 0 | 1;
    created_at: string;
  };
  // The ledger nobody edits (ADR-0023 §4, CU-08): the balance moves in the same transaction.
  stock_movement: {
    id: string;
    product_id: string;
    kind: StockMovementKind;
    // Signed: what the movement added or took away.
    quantity_milli: number;
    stock_after_milli: number;
    // The sale, return or receiving it comes from.
    origin_id: string | null;
    write_off_reason: WriteOffReason | null;
    // The text of «Otro» (RF-IN-12).
    reason_text: string | null;
    user_id: string;
    created_at: string;
    day: string;
  };
  // CU-03: opened once per key (the operation it is about), closed by itself or reviewed with a comment.
  anomaly: {
    id: string;
    type: AnomalyType;
    key: string;
    // The product, file or amount it is about.
    subject: string;
    // What it shows to decide, as JSON (ADR-0022 §3).
    data: string | null;
    origin_id: string | null;
    // null when no one did it (a daily task, ADR-0037).
    user_id: string | null;
    created_at: string;
    day: string;
    closed_at: string | null;
    reviewed_at: string | null;
    reviewed_by: string | null;
    review_comment: string | null;
  };
  // Only the parameters changed in Administración: the others keep their initial value (RF-CF-04).
  param: {
    id: string;
    // Ten-thousandths of the parameter's own unit (%, $, días, m…).
    value_e4: number;
    updated_at: string;
  };
  // RF-RE-03: the categories of Costos fijos, in their order.
  fixed_cost_category: {
    name: string;
    position: number;
  };
  // A file on disk, named by the hash of its content (ADR-0026 §6).
  file: {
    hash: string;
    kind: FileKind;
    content_type: string;
    bytes: number;
    created_at: string;
  };
  // Correlative numbers (order P-0045) and the catalog version (ADR-0022 §5, ADR-0029 §2).
  counter: {
    name: "catalog" | "order";
    value: number;
  };
}
