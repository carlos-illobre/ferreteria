// Tables of Planillas e Historial de precios (CU-04, ADR-0025): the last sheet of each supplier and the pending
// ones, each import with its price changes (RF-LP-07) and each parser's VAT answer (RF-LP-06).
import type { Generated } from "kysely";
import type { SheetStep } from "@shared/lists/sheetPathTypes";
import type { ParserRequest } from "@shared/lists/types";

// RF-LP-06: the sheet says it; the user answered the question; or, imported at start by a new parser that does not
// know it (RF-LP-04), the previous answer of that format was taken.
export type VatSource = "sheet" | "answered" | "previous";

// A sheet no parser imported (pending or rejected) always has its file: one missing at start is discarded
// (RF-CF-07). Its rows are narrowed with `$narrowType<SheetWithFile>()`.
export interface SheetWithFile {
  file_hash: string;
}

export interface ListsTables {
  supplier_sheet: {
    id: string;
    // null while no parser said whose it is.
    supplier_id: string | null;
    // Stored as <file_hash>.<file_kind> (ADR-0026 §6); file_name is the name it was uploaded with. null: a sheet in
    // force whose file was missing at start (a database restored on a new machine, RF-CF-07).
    file_hash: string | null;
    file_kind: "xlsx" | "xls" | "csv";
    file_name: string;
    // current: the supplier's list in force (only the last one is kept, RF-LP-18); pending: no parser knows
    // it; rejected: two parsers recognise it.
    state: "current" | "pending" | "rejected";
    // On a pending sheet: the new parser that reads it, waiting for the VAT answer (RF-LP-04, RF-LP-06).
    parser_id: string | null;
    uploaded_at: string;
    imported_at: string | null;
    product_count: number;
    offer_count: number;
    // null until imported.
    is_with_vat: 0 | 1 | null;
    vat_source: VatSource | null;
    // «Pedir el parser nuevo» (RF-LP-02, RF-LP-04).
    parser_requested_at: string | null;
    parser_request_state: ParserRequest["state"] | null;
    // The issue that asked for it (ADR-0025 §3), commented on when the parser delivered does not read it.
    parser_issue_number: number | null;
    // ADR-0067 §3: the version of the recipe that read it (list_recipe.id); null: an old reader did.
    recipe_id: string | null;
    // RF-LP-22: how it was checked and what was left out (CheckedSheet); null: before this.
    checked: string | null;
  };
  // ADR-0067 §3: how each format is read. Every version is kept; only one is in use.
  list_recipe: {
    id: string;
    // The same id as parser_id in supplier_sheet and parser_vat.
    format_id: string;
    // 1, 2… in each format.
    version: number;
    state: "current" | "previous";
    // Recipe, checked every time it is read (checkRecipe).
    recipe: string;
    // The second one, written apart, that reads every list too; null: the supplier's old reader does (ADR-0067 §6).
    second: string | null;
    // What people said that goes on being true the next month (Ruling[]), and what they told whoever writes the recipe
    // (Telling[]).
    rulings: string;
    told: string;
    // The AI that made it; null: it came with the application.
    model: string | null;
    created_at: string;
  };
  // ADR-0067 §7: where a sheet that is not imported yet is, and how it ended.
  sheet_path: {
    // supplier_sheet.id: a path lasts as long as its sheet.
    sheet_id: string;
    step: SheetStep["kind"];
    // What the screens show of that step (ShownStep).
    shown: string;
    // What was done and said so far (PathWork).
    work: string;
    // It grows with each answer: one given to an older one comes late.
    round: number;
    // Who uploaded it; null: nobody, at start.
    user_id: string | null;
    updated_at: string;
  };
  // RF-LP-24: «Está mal»: who said so, over which price and row, and how it was settled; one open at most for each product.
  price_doubt: {
    id: string;
    product_id: string;
    user_id: string;
    note: string | null;
    price_e4: number | null;
    list_row: number | null;
    created_at: string;
    settled_at: string | null;
    settled_by: string | null;
    result: "right" | "corrected" | null;
  };
  list_import: {
    id: string;
    supplier_id: string;
    file_name: string;
    imported_at: string;
    day: string;
    product_count: number;
    new_count: number;
    up_count: number;
    down_count: number;
    gone_count: number;
    unread_count: number;
    // null on the supplier's first list.
    average_change_e2: number | null;
    // RF-LP-06: whether its prices include VAT; null: a supplier with nothing in its list when this was added.
    is_with_vat: 0 | 1 | null;
    // ADR-0067 §5: the file, and the day its name says (YYYY-MM-DD), to know an old list; null: before this, or it says none.
    file_hash: string | null;
    list_day: string | null;
  };
  // Only what changed: the history of a product is its changes (RF-LP-07).
  list_price_change: {
    import_id: string;
    product_id: string;
    // null: new in this list.
    before_e4: number | null;
    // null: no longer in the list (discontinued).
    now_e4: number | null;
  };
  // RF-LP-06: the VAT rate a product had until this list changed it, in hundredths of a percent.
  vat_rate_change: {
    import_id: string;
    product_id: string;
    before_e2: number;
    // That rate was the general one of then (ADR-0065).
    was_vat_general: Generated<0 | 1>;
  };
  // RF-PR-16: the general VAT rate there was until each change of the parameter, in hundredths of a percent.
  general_vat_change: {
    changed_at: string;
    before_e2: number;
  };
  // RF-LP-06: the last answer of the VAT selector for a parser that does not know it.
  parser_vat: {
    parser_id: string;
    is_with_vat: 0 | 1;
    answered_at: string;
  };
}
