// CU-18 RF-GE-08 RF-GE-09 RF-GE-10, ADR-0034 §1 and §5–6, ADR-0026 §2: what a feature's route that reads a document
// photo calls. Over the month's cap nothing is read (409); otherwise the abandoned photos go, the photo (the body,
// WebP) is kept until the reading is confirmed or discarded, and every paid reading is recorded. With no provider
// chosen nothing is read nor paid: the photo waits to be an example, without a document. A retry with the same
// Idempotency-Key gets the first answer without paying again.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { saveFile } from "@backend/app/saveFile";
import type { DocumentKind, PhotoReading } from "@shared/reading/types";
import { deleteAbandoned } from "./deleteAbandoned";
import type { DocumentOf } from "./documentSchemas";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import { monthSpend } from "./monthSpend";
import { readDocument, type DocumentRead } from "./readDocument";
import { waitForExample } from "./waitForExample";

interface Paid {
  kind: DocumentKind;
  hash: string | null;
  bytes: number;
  read: DocumentRead<DocumentKind>;
}

const record = async (c: Context<AppEnv>, { kind, hash, bytes, read }: Paid): Promise<string> => {
  const now = c.var.clock();
  const id = newId(now);
  await c.var.db
    .insertInto("ai_reading")
    .values({
      ...{ id, kind, file_hash: hash, bytes, duration_ms: read.durationMs, cost_usd_e6: read.costUsdE6 },
      ...{ is_corrected: 0, created_at: now.toISOString(), day: businessDay(now) },
    })
    .execute();
  return id;
};

export const readPhoto = async <K extends DocumentKind>(
  c: Context<AppEnv>,
  kind: K,
): Promise<PhotoReading<DocumentOf<K>>> => {
  const { db, filesDir } = c.var;
  const spend = await monthSpend(db, c.var.clock());
  if (spend === "over") throw new ApiError(409, "ai_cap_reached", "This month's AI spending cap is used up.");
  await deleteAbandoned(db, filesDir, c.var.clock());
  if (spend === "notChosen") return { readingId: await waitForExample(c, kind), document: null, spend };
  const hash = (await saveFile(c, ["webp"])).replace(/\.webp$/, "");
  const image = new Uint8Array(await c.req.arrayBuffer());
  const read = await readDocument(c.var, kind, image).catch(async (error: unknown) => {
    await deleteUnusedImages(db, filesDir, [hash]);
    throw error;
  });
  const { document } = read;
  const readingId = await record(c, { kind, hash: document && hash, bytes: image.byteLength, read });
  if (!document) {
    await deleteUnusedImages(db, filesDir, [hash]);
    throw new ApiError(502, "reading_failed", "The photo could not be read.");
  }
  return { readingId, document, spend: await monthSpend(db, c.var.clock()) };
};
