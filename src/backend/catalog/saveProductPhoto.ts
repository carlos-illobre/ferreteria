// RF-IN-11, ADR-0026 §3: a product's new photo (and its thumbnail) replaces the one before, whose files are
// deleted unless another product shows them; null leaves it without photo. Every device hears of it (ADR-0029 §3).
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@backend/app/apiError";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { deleteFile } from "@backend/app/deleteFile";
import { events } from "@backend/app/events";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import type { CatalogSaved, SavePhoto } from "@shared/catalog/types";

// «<hash>.webp» → «<hash>», as the product keeps it.
const hashOf = (name: string): string => name.slice(0, -".webp".length);

const hashesOf = (c: Context<AppEnv>, files: SavePhoto["files"]): [string | null, string | null] => {
  if (!files) return [null, null];
  const names = [files.photo, files.thumb];
  if (names.some((name) => !existsSync(join(c.var.filesDir, name))))
    throw new ApiError(400, "file_not_found", "Upload the photo first.");
  return [hashOf(files.photo), hashOf(files.thumb)];
};

const deleteUnused = async (
  db: Kysely<Database>,
  filesDir: string,
  hashes: (string | null)[],
): Promise<void> => {
  for (const hash of hashes) {
    if (hash === null) continue;
    const user = await db
      .selectFrom("product")
      .select("id")
      .where((eb) => eb.or([eb("photo_hash", "=", hash), eb("thumb_hash", "=", hash)]))
      .executeTakeFirst();
    if (!user) await deleteFile(filesDir, `${hash}.webp`);
  }
};

export const saveProductPhoto = async (
  c: Context<AppEnv>,
  { productId, files }: SavePhoto,
): Promise<CatalogSaved> => {
  const [photo_hash, thumb_hash] = hashesOf(c, files);
  const { version, before } = await c.var.db.transaction().execute(async (trx) => {
    const before = await forUpdate(
      trx.selectFrom("product").select(["photo_hash", "thumb_hash"]).where("id", "=", productId),
    ).executeTakeFirst();
    if (!before) throw new ApiError(404, "product_not_found", "The product does not exist.");
    await trx.updateTable("product").set({ photo_hash, thumb_hash }).where("id", "=", productId).execute();
    return { version: await bumpCatalogVersion(trx, [productId]), before };
  });
  await deleteUnused(c.var.db, c.var.filesDir, [before.photo_hash, before.thumb_hash]);
  events.sendAll("catalogChanged", { version });
  return { version };
};
