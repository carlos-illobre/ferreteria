// Tests only (ADR-0046): what Anomalías' tests add on top of the common invented data: anomalies as each use case
// opens them, a pending sheet with its stored file and a provisional product (RF-CO-08).
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AnomaliesData, Anomaly, AnomalyData, AnomalyType, TypedAnomaly } from "@shared/anomalies/types";
import { openAnomaly } from "@backend/app/openAnomaly";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

export const { products: ids, suppliers } = commonIds;

interface Opened {
  subject: string;
  originId?: string;
  // Opened by no one (a daily task) when false.
  isByUser?: boolean;
  at?: string;
}

// As its use case opens it (@shared/anomalies/kinds).
export type AddedAnomaly = TypedAnomaly & Opened;
// With data of another shape, as an older version could have stored it, or none.
export type StoredAnomaly = { type: AnomalyType; data: unknown } & Opened;

// Returns the anomaly's id.
export const addStoredAnomaly = async (app: TestApp, anomaly: StoredAnomaly): Promise<string> => {
  const key = crypto.randomUUID();
  const typed = { type: anomaly.type, data: anomaly.data } as TypedAnomaly;
  await openAnomaly(app.db, {
    ...typed,
    key,
    subject: anomaly.subject,
    originId: anomaly.originId ?? null,
    userId: anomaly.isByUser === false ? null : app.userId,
    now: new Date(anomaly.at ?? "2026-12-16T13:42:00.000Z"),
  });
  const { id } = await app.db
    .selectFrom("anomaly")
    .select("id")
    // A kind that counts adds its id after the key (ADR-0052 §3).
    .where("key", "like", `%:${key}%`)
    .executeTakeFirstOrThrow();
  return id;
};

export const addAnomaly = (app: TestApp, anomaly: AddedAnomaly): Promise<string> =>
  addStoredAnomaly(app, anomaly);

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
      parser_issue_number: null,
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

// The only anomaly of a new server, as the server sends it (an amount compared, a number in pesos).
export const storedLookOf = async (
  type: AnomalyType,
  subject: string,
  data: unknown,
): Promise<Anomaly | undefined> => {
  const app = await seededApp();
  await addStoredAnomaly(app, { type, subject, data });
  return ((await (await app.request("/api/anomalies/anomalies")).json()) as AnomaliesData).anomalies[0];
};

export const lookOf = <T extends AnomalyType>(
  type: T,
  subject: string,
  data: AnomalyData<T>,
): Promise<Anomaly | undefined> => storedLookOf(type, subject, data);

// A case of the look of a type: what the use case stored and what the screen shows of it.
export type LookCase = {
  [T in AnomalyType]: { id: string; type: T; subject: string; data: AnomalyData<T>; look: Partial<Anomaly> };
}[AnomalyType];
