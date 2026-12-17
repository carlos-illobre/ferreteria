// Tests only (ADR-0046): what Anomalías' tests add on top of the common invented data: anomalies as each use case
// opens them, a pending sheet with its stored file and a provisional product (RF-CO-08).
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AnomaliesData, Anomaly, AnomalyType } from "@shared/anomalies/types";
import { openAnomaly } from "@backend/app/openAnomaly";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

export const { products: ids, suppliers } = commonIds;

export interface AddedAnomaly {
  type: AnomalyType;
  subject: string;
  data: unknown;
  originId?: string;
  // Opened by no one (a daily task) when false.
  isByUser?: boolean;
  at?: string;
}

// Returns the anomaly's id.
export const addAnomaly = async (app: TestApp, anomaly: AddedAnomaly): Promise<string> => {
  const key = crypto.randomUUID();
  await openAnomaly(app.db, {
    type: anomaly.type,
    key,
    subject: anomaly.subject,
    data: anomaly.data,
    originId: anomaly.originId ?? null,
    userId: anomaly.isByUser === false ? null : app.userId,
    now: new Date(anomaly.at ?? "2026-12-16T13:42:00.000Z"),
  });
  const { id } = await app.db
    .selectFrom("anomaly")
    .select("id")
    .where("key", "like", `%${key}`)
    .executeTakeFirstOrThrow();
  return id;
};

export const sheetHash = "a".repeat(64);

// A sheet no parser reads, stored as a CSV, and its anomaly (CU-04, RF-LP-02).
export const addPendingSheet = async (
  app: TestApp,
  csv = "Código;Descripción;Precio\nA-1;Tarugo 8 mm;1.234,50\n",
): Promise<{ sheetId: string; anomalyId: string }> => {
  const sheetId = crypto.randomUUID();
  await writeFile(join(app.filesDir, `${sheetHash}.csv`), csv);
  await app.db
    .insertInto("supplier_sheet")
    .values({
      id: sheetId,
      supplier_id: null,
      file_hash: sheetHash,
      file_kind: "csv",
      file_name: "lista-precios-dic.csv",
      state: "pending",
      parser_id: null,
      uploaded_at: "2026-12-16T12:15:00.000Z",
      imported_at: null,
      product_count: 0,
      offer_count: 0,
      is_with_vat: null,
      vat_source: null,
      parser_requested_at: null,
      parser_request_state: null,
    })
    .execute();
  const anomalyId = await addAnomaly(app, {
    type: "sheetWithoutParser",
    subject: "lista-precios-dic.csv",
    data: { sheetId, sheets: [{ name: "Sheet1", rows: 2 }] },
    originId: sheetId,
  });
  return { sheetId, anomalyId };
};

// RF-CO-08: a product made from a delivery note line, with 3 units received.
export const addProvisional = async ({ db }: TestApp): Promise<string> => {
  const id = crypto.randomUUID();
  await db
    .insertInto("product")
    .values({
      id,
      supplier_id: suppliers.ixnova,
      code: null,
      name: "Tarugo 8 mm con tope",
      brand: null,
      presentation: null,
      search_text: "tarugo 8 mm con tope",
      units_per_pack: null,
      list_price_e4: null,
      is_list_with_vat: 0,
      vat_rate_e2: 2100,
      supplier_price_e4: null,
      quantity_note: null,
      offer_price_e4: null,
      offer_until_day: null,
      unit: null,
      sale_step_milli: null,
      status: "provisional",
      stock_milli: 3000,
      is_counted: 0,
      location: null,
      min_stock_milli: null,
      last_markup_e2: null,
      photo_hash: null,
      thumb_hash: null,
      list_sheet: null,
      linked_product_id: null,
      catalog_version: 1,
      created_at: "2026-12-15T14:00:00.000Z",
    })
    .execute();
  return id;
};

export const screen = async (app: TestApp): Promise<Anomaly[]> =>
  ((await (await app.request("/api/anomalies/anomalies")).json()) as AnomaliesData).anomalies;

// The only anomaly of a new server, as the screen shows it.
export const lookOf = async (
  type: AnomalyType,
  subject: string,
  data: unknown,
): Promise<Anomaly | undefined> => {
  const app = await seededApp();
  await addAnomaly(app, { type, subject, data });
  return (await screen(app))[0];
};

// A case of the look of a type: what the use case stored and what the screen shows of it.
export interface LookCase {
  id: string;
  type: AnomalyType;
  subject: string;
  data: unknown;
  look: Partial<Anomaly>;
}
