// CU-04 P-12, RF-LP-02, RF-LP-04, RF-LP-05, RF-LP-06, RF-LP-18, RF-CF-07: the sheet in force of each supplier, newest first
// (the one imported today is «Nueva»), then the files no parser could take, as Planillas shows them.
import type { Kysely, Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { VatSource } from "@backend/db/tables/lists";
import { businessDay } from "@backend/app/businessDay";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { SheetStep } from "@shared/lists/sheetPathTypes";
import type { SupplierList } from "@shared/lists/types";
import type { CheckedSheet } from "./replaceSheet";
import { importedWhen } from "@backend/app/importedWhen";

type Row = Selectable<Database["supplier_sheet"]> & {
  supplier: string | null;
  step: SheetStep["kind"] | null;
};

const sources: Record<VatSource, string> = {
  sheet: "lo dice la planilla",
  answered: "respondido al importar",
  previous: "la respuesta anterior de este formato",
};

const vatOf = ({ is_with_vat, vat_source }: Row): SupplierList["vat"] =>
  vat_source === null ? null : { label: is_with_vat ? "Con IVA" : "Sin IVA", source: sources[vat_source] };

const stateOf = (row: Row, isNewest: boolean, now: Date): SupplierList["state"] =>
  row.state === "current" && isNewest && businessDay(new Date(row.imported_at as string)) === businessDay(now)
    ? "new"
    : row.state;

const requestOf = (row: Row): Pick<SupplierList, "parserRequest"> =>
  row.parser_requested_at && row.parser_request_state
    ? {
        parserRequest: {
          on: dayMonth(businessDay(new Date(row.parser_requested_at))),
          state: row.parser_request_state,
        },
      }
    : {};

// RF-LP-22: how many of its cells were checked.
const checkOf = ({ checked }: Row): Pick<SupplierList, "checkedCells"> =>
  checked === null ? {} : { checkedCells: (JSON.parse(checked) as CheckedSheet).cellCount };

const listOf = (row: Row, isNewest: boolean, now: Date): SupplierList => ({
  supplier: row.supplier,
  file: row.file_name,
  importedAt: importedWhen(row.imported_at ?? row.uploaded_at, now),
  productCount: row.product_count,
  offerCount: row.offer_count,
  vat: vatOf(row),
  state: stateOf(row, isNewest, now),
  ...requestOf(row),
  ...checkOf(row),
  ...(row.step === null || row.state === "current" ? {} : { step: row.step }),
  // RF-CF-07: a list in force whose file was missing at start has nothing to see nor download.
  ...(row.file_hash === null
    ? {}
    : { sheetId: row.id, fileUrl: `/api/files/${row.file_hash}.${row.file_kind}` }),
});

export const supplierLists = async (db: Kysely<Database>, now: Date): Promise<SupplierList[]> => {
  const rows = await db
    .selectFrom("supplier_sheet")
    .leftJoin("supplier", "supplier.id", "supplier_sheet.supplier_id")
    .selectAll("supplier_sheet")
    .leftJoin("sheet_path", "sheet_path.sheet_id", "supplier_sheet.id")
    .select(["supplier.name as supplier", "sheet_path.step"])
    .orderBy("supplier_sheet.imported_at", "desc")
    .orderBy("supplier_sheet.uploaded_at", "desc")
    .execute();
  const imported = rows.filter(({ state }) => state === "current");
  const unread = rows.filter(({ state }) => state !== "current");
  return [...imported, ...unread].map((row, index) => listOf(row, index === 0, now));
};
