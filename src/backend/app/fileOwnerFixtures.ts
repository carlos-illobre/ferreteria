// Tests only (ADR-0026 §6, ADR-0047 §3): a stored file and the row that names it, as each screen that shows files
// records it: a product's photo, a customer's logo, a capture of Sugerencias, a document photo waiting for its
// reading and a supplier's sheet. The same content may be named by several rows.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { commonIds } from "@backend/db/seed/commonIds";
import type { DocumentKind } from "@shared/reading/types";
import type { TestApp } from "./testApp";

const at = "2026-12-16T15:00:00.000Z";
const day = "2026-12-16";

let stored = 0;

// A file on disk with new made-up content of its kind; returns its hash.
export const storeFile = (app: TestApp, kind: "webp" | "csv"): string => {
  const seed = (stored += 1);
  const content = kind === "webp" ? `RIFF\0\0\0\0WEBP${seed}` : `codigo;precio\n${seed};1\n`;
  const hash = createHash("sha256").update(content).digest("hex");
  writeFileSync(join(app.filesDir, `${hash}.${kind}`), content);
  return hash;
};

export const nameAsProductPhoto = async ({ db }: TestApp, hash: string): Promise<void> => {
  await db
    .updateTable("product")
    .set({ thumb_hash: hash })
    .where("id", "=", commonIds.products.tape)
    .execute();
};

export const nameAsLogo = async ({ db }: TestApp, hash: string): Promise<void> => {
  await db
    .insertInto("customer")
    .values({
      ...{ id: `customer-${hash}`, name: "Cliente de prueba", description: "", logo_hash: hash },
      ...{ invoice_type: "B", cuit: null, can_use_account: 0, blocked_at: null, created_at: at },
    })
    .execute();
};

// Of a report somebody else sent: whoever sent one sees its captures (RF-EM-07).
export const nameAsShot = async ({ db }: TestApp, hash: string): Promise<void> => {
  const reportId = `report-${hash}`;
  await db
    .insertInto("feedback_report")
    .values({
      ...{ id: reportId, kind: "error", state: "open", message: "No anda", from_title: "Vender" },
      ...{ from_path: "/sell", user_id: commonIds.users[1], created_at: at },
    })
    .execute();
  await db
    .insertInto("feedback_shot")
    .values({ report_id: reportId, position: 0, name: "Vender", file_hash: hash })
    .execute();
};

export const nameAsReading = async ({ db }: TestApp, hash: string, kind: DocumentKind): Promise<void> => {
  await db
    .insertInto("ai_reading")
    .values({
      ...{ id: `reading-${kind}-${hash}`, kind, file_hash: hash, bytes: 1, duration_ms: 1, cost_usd_e6: 1 },
      ...{ is_corrected: 0, created_at: at, day },
    })
    .execute();
};

export const nameAsSheet = async ({ db }: TestApp, hash: string): Promise<void> => {
  await db
    .insertInto("supplier_sheet")
    .values({
      ...{ id: `sheet-${hash}`, supplier_id: commonIds.suppliers.erpa, file_hash: hash, file_kind: "csv" },
      ...{ file_name: "lista.csv", state: "current", uploaded_at: at, imported_at: at },
      ...{ product_count: 1, offer_count: 0 },
    })
    .execute();
};
