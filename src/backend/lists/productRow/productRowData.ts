// GET /api/lists/productRow/:productId (RF-LP-23, ADR-0067 §8): the product's row in its supplier's sheet, read from the file now and never
// from what the import kept, which could repeat the mistake it is there to show.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { importedWhen } from "@backend/app/importedWhen";
import { sheetOfAccount } from "@backend/app/sheetOfAccount";
import type { Database } from "@backend/db/schema";
import { canAny } from "@modules/access/shared/can";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { ProductRow, SupplierRow } from "@shared/lists/productRowTypes";
import { dayInName } from "../dayInName";
import type { PathWork } from "../path/pathTypes";
import type { ProductPlace } from "../parsedList";
import { codesOfSupplier, hasSheetFile, sheetTabs } from "../sheetTabs";
import { doubtOf } from "./priceDoubts";
import { rowsOfCode } from "./rowsOfCode";

const productOf = async (db: Kysely<Database>, id: string) => {
  const product = await db
    .selectFrom("product")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .select(["product.id", "code", "supplier_id", "status", "is_price_kept", "list_sheet", "list_cells"])
    .select("supplier.name as supplier")
    .where("product.id", "=", id)
    .executeTakeFirst();
  if (!product) throw new ApiError(404, "product_not_found", "There is no such product.");
  return product;
};

type Product = Awaited<ReturnType<typeof productOf>>;

const sheetInForce = (db: Kysely<Database>, supplierId: string) =>
  db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("supplier_id", "=", supplierId)
    .where("state", "=", "current")
    .executeTakeFirst();

type Sheet = NonNullable<Awaited<ReturnType<typeof sheetInForce>>>;

const dayText = (day: string): string => day.split("-").reverse().join("/");
const dayOf = ({ file_name, imported_at }: Sheet): string =>
  dayText(dayInName(file_name) ?? businessDay(new Date(String(imported_at))));

// The list its price came from: the last one that changed it.
const keptSince = async (db: Kysely<Database>, { id, is_price_kept }: Product): Promise<string | null> => {
  if (!is_price_kept) return null;
  const last = await db
    .selectFrom("list_price_change")
    .innerJoin("list_import", "list_import.id", "list_price_change.import_id")
    .select(["list_import.day", "list_day"])
    .where("product_id", "=", id)
    .where("now_e4", "is not", null)
    .orderBy("imported_at", "desc")
    .executeTakeFirst();
  return last ? dayText(last.list_day ?? last.day) : null;
};

// A newer one on its way, of this supplier as far as it is known.
const waitingOf = async (
  db: Kysely<Database>,
  supplier: string,
  now: Date,
): Promise<ProductRow["waiting"]> => {
  const rows = await db
    .selectFrom("supplier_sheet")
    .innerJoin("sheet_path", "sheet_path.sheet_id", "supplier_sheet.id")
    .select(["file_name", "uploaded_at", "work"])
    .where("supplier_sheet.state", "!=", "current")
    .orderBy("uploaded_at", "desc")
    .execute();
  const own = rows.find(({ work }) => {
    const { supplier: said, readAs } = JSON.parse(work) as PathWork;
    return (said ?? readAs) === supplier;
  });
  return own ? { file: own.file_name, uploadedAt: importedWhen(own.uploaded_at, now) } : null;
};

interface Found extends Pick<ProductRow, "state" | "rows" | "hiddenColumns"> {
  rows: SupplierRow[];
}

const none = { rows: [], hiddenColumns: 0 };

const findRows = async (c: Context<AppEnv>, product: Product, sheet: Sheet | undefined): Promise<Found> => {
  const { db, filesDir, session } = c.var;
  if (!sheet || !hasSheetFile(filesDir, sheet)) return { ...none, state: "noFile" };
  const tabs = await sheetOfAccount(session.userId, () => sheetTabs(filesDir, sheet));
  const columns = JSON.parse(product.list_cells ?? "{}") as ProductPlace["columns"];
  const asked = { code: String(product.code), tab: product.list_sheet, columns };
  const rows = rowsOfCode(tabs, asked, await codesOfSupplier(db, product.supplier_id));
  const names = new Set(rows.map(({ tab }) => tab));
  const hiddenColumns = tabs
    .filter(({ name }) => names.has(name))
    .reduce((sum, { hiddenColumns: hidden }) => sum + hidden, 0);
  return { state: rows.length ? "found" : "notFound", rows, hiddenColumns };
};

// What of the sheet each permission opens: seeing it whole, and its file.
const openings = (
  { var: { permissions } }: Context<AppEnv>,
  sheet: Sheet | undefined,
  { state }: Found,
): Pick<ProductRow, "sheetId" | "fileUrl"> => {
  if (!sheet || state === "noFile") return { sheetId: null, fileUrl: null };
  const file = `/api/files/${sheet.file_hash}.${sheet.file_kind}`;
  return {
    sheetId: canAny(permissions, ["lists.view"]) ? sheet.id : null,
    fileUrl: canAny(permissions, ["lists.import"]) ? file : null,
  };
};

export const productRowData = async (c: Context<AppEnv>, productId: string): Promise<ProductRow> => {
  const { db, clock } = c.var;
  const product = await productOf(db, productId);
  const sheet = await sheetInForce(db, product.supplier_id);
  const found = await findRows(c, product, sheet);
  return {
    ...{ supplier: product.supplier, list: sheet ? { file: sheet.file_name, day: dayOf(sheet) } : null },
    ...{ ...found, isGone: product.status === "discontinued", keptSince: await keptSince(db, product) },
    waiting: await waitingOf(db, product.supplier, clock()),
    ...openings(c, sheet, found),
    doubt: await doubtOf(db, productId, clock()),
  };
};
