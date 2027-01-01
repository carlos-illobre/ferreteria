// CU-18 RF-GE-08 to RF-GE-11, ADR-0034 §1 and §5–6, ADR-0026 §2: what a feature's route that reads a document
// photo calls. The abandoned photos go first. With no model chosen nothing is read nor paid: the photo waits to be an
// example, without a document; chosen without its key, it is not even kept. What may pass the month's cap is not read (409);
// otherwise the photo (the body, WebP) is kept until the reading is confirmed or discarded, and every paid reading is
// recorded. A retry with the same Idempotency-Key gets the first answer without paying again. To whoever asked to see it live
// (ADR-0034 §9) it tells each stage and each line, as `shown` gives it, and the answer is the same.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import { idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import { newId } from "@backend/app/newId";
import { saveFile } from "@backend/app/saveFile";
import type { AiSpend, DocumentKind, PhotoReading } from "@shared/reading/types";
import { deleteAbandoned } from "./deleteAbandoned";
import type { LiveReading } from "./documentPreview";
import type { DocumentOf } from "./documentSchemas";
import { holdSpend } from "./holdSpend";
import { monthSpend } from "./monthSpend";
import { readDocument, type DocumentRead } from "./readDocument";
import { readerInUse, type ReaderInUse } from "./readerInUse";
import { waitForExample } from "./waitForExample";

interface Paid {
  kind: DocumentKind;
  hash: string;
  bytes: number;
  read: DocumentRead<DocumentKind>;
}

const record = async (c: Context<AppEnv>, { kind, hash, bytes, read }: Paid): Promise<void> => {
  const now = c.var.clock();
  await c.var.db
    .insertInto("ai_reading")
    .values({
      ...{
        id: read.id,
        kind,
        file_hash: read.document instanceof ApiError ? null : hash,
        bytes,
        duration_ms: read.durationMs,
      },
      ...{ cost_usd_e6: read.costUsdE6, is_corrected: 0 },
      ...{ created_at: now.toISOString(), day: businessDay(now) },
    })
    .execute();
};

// Its key deleted meanwhile, this photo was read all the same.
const spendOnceRead = async (c: Context<AppEnv>): Promise<Exclude<AiSpend, "notChosen">> => {
  const spend = await monthSpend(c.var);
  return spend === "notChosen" ? "ok" : spend;
};

// What a feature does with a document besides reading it.
export interface PhotoLinks<K extends DocumentKind> {
  // Once the AI is looking at the photo, some seconds: to make ready what linking the document needs.
  whileLooking?: () => void;
  // A line as the screen shows it while the rest is read; without it, as it was read.
  shown?: LiveReading<K>["shown"];
}

interface PhotoAsked<K extends DocumentKind> extends PhotoLinks<K> {
  kind: K;
}

// The photo is here, whole.
const liveOf = <K extends DocumentKind>(
  { env: { tell } }: Context<AppEnv>,
  shown: LiveReading<K>["shown"],
): LiveReading<K> | undefined => {
  tell?.({ stage: "received" });
  return tell && { tell, shown };
};

const readHeld = async <K extends DocumentKind>(
  c: Context<AppEnv>,
  { kind, shown, whileLooking }: PhotoAsked<K>,
  use: ReaderInUse,
): Promise<PhotoReading<DocumentOf<K>>> => {
  const { db, filesDir } = c.var;
  const hash = (await saveFile(c, ["webp"])).replace(/\.webp$/, "");
  try {
    const image = new Uint8Array(await c.req.arrayBuffer());
    // The request layer lets no action in without it.
    const photoKey = c.req.header(idempotencyKeyHeader) as string;
    whileLooking?.();
    const read = await readDocument(c.var, { use, kind, image, photoKey, live: liveOf(c, shown) });
    const { id: readingId, document, isCharged } = read;
    if (isCharged) await record(c, { kind, hash, bytes: image.byteLength, read });
    if (document instanceof ApiError) throw document;
    return { readingId, document, spend: await spendOnceRead(c) };
  } catch (error) {
    await deleteUnusedImages(db, filesDir, [hash]);
    throw error;
  }
};

const readWith = async <K extends DocumentKind>(
  c: Context<AppEnv>,
  asked: PhotoAsked<K>,
  use: ReaderInUse,
): Promise<PhotoReading<DocumentOf<K>>> => {
  const letGo = await holdSpend(c.var, use);
  if (!letGo) throw new ApiError(409, "ai_cap_reached", "This month's AI spending cap is used up.");
  return readHeld(c, asked, use).finally(letGo);
};

export const readPhoto = async <K extends DocumentKind>(
  c: Context<AppEnv>,
  kind: K,
  links: PhotoLinks<K> = {},
): Promise<PhotoReading<DocumentOf<K>>> => {
  const { db, filesDir, clock } = c.var;
  await deleteAbandoned(db, filesDir, clock());
  const use = await readerInUse(c.var);
  if (typeof use !== "string") return readWith(c, { ...links, kind }, use);
  const readingId = use === "notChosen" ? await waitForExample(c, kind) : newId(clock());
  return { readingId, document: null, spend: "notChosen" };
};
