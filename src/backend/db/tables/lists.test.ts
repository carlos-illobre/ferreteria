// The tables of Planillas against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { ListsTables } from "./lists";

const expected: ColumnKinds<ListsTables> = {
  supplier_sheet: {
    id: "text",
    supplier_id: "text null",
    file_hash: "text null",
    file_kind: "text",
    file_name: "text",
    state: "text",
    parser_id: "text null",
    uploaded_at: "text",
    imported_at: "text null",
    product_count: "integer",
    offer_count: "integer",
    is_with_vat: "integer null",
    vat_source: "text null",
    parser_requested_at: "text null",
    parser_request_state: "text null",
    parser_issue_number: "integer null",
    recipe_id: "text null",
    checked: "text null",
  },
  list_recipe: {
    id: "text",
    format_id: "text",
    version: "integer",
    state: "text",
    recipe: "text",
    second: "text null",
    rulings: "text",
    told: "text",
    model: "text null",
    created_at: "text",
  },
  sheet_path: {
    sheet_id: "text",
    step: "text",
    shown: "text",
    work: "text",
    round: "integer",
    user_id: "text null",
    updated_at: "text",
  },
  list_import: {
    id: "text",
    supplier_id: "text",
    file_name: "text",
    imported_at: "text",
    day: "text",
    product_count: "integer",
    new_count: "integer",
    up_count: "integer",
    down_count: "integer",
    gone_count: "integer",
    unread_count: "integer",
    average_change_e2: "integer null",
    is_with_vat: "integer null",
    file_hash: "text null",
    list_day: "text null",
  },
  list_price_change: {
    import_id: "text",
    product_id: "text",
    before_e4: "integer null",
    now_e4: "integer null",
  },
  vat_rate_change: {
    import_id: "text",
    product_id: "text",
    before_e2: "integer",
    was_vat_general: "integer",
  },
  general_vat_change: { changed_at: "text", before_e2: "integer" },
  parser_vat: { parser_id: "text", is_with_vat: "integer", answered_at: "text" },
};

it("ADR-0022 §6: the tables of Planillas match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
