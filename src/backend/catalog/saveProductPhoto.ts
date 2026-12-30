// RF-IN-11, ADR-0026 §3: a product's new photo (and its thumbnail) replaces the one before, whose files are
// deleted unless another product or a customer shows them; null leaves it without photo. Every device hears of it (ADR-0029 §3).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { auditSummary } from "@backend/app/audit";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import { events } from "@backend/app/events";
import { uploadedHash } from "@backend/app/uploadedHash";
import { forUpdate } from "@backend/db/dialect";
import type { CatalogSaved, SavePhoto } from "@shared/catalog/types";

const hashesOf = (filesDir: string, files: SavePhoto["files"]): [string | null, string | null] =>
  files ? [uploadedHash(filesDir, files.photo), uploadedHash(filesDir, files.thumb)] : [null, null];

export const saveProductPhoto = async (
  c: Context<AppEnv>,
  { productId, files }: SavePhoto,
): Promise<CatalogSaved> => {
  if (!files) auditSummary({ type: "catalog.photoDeleted" });
  const [photo_hash, thumb_hash] = hashesOf(c.var.filesDir, files);
  const { version, before } = await c.var.db.transaction().execute(async (trx) => {
    const before = await forUpdate(
      trx.selectFrom("product").select(["photo_hash", "thumb_hash"]).where("id", "=", productId),
    ).executeTakeFirst();
    if (!before) throw new ApiError(404, "product_not_found", "The product does not exist.");
    await trx.updateTable("product").set({ photo_hash, thumb_hash }).where("id", "=", productId).execute();
    return { version: await bumpCatalogVersion(trx, [productId]), before };
  });
  await deleteUnusedImages(c.var.db, c.var.filesDir, [before.photo_hash, before.thumb_hash]);
  events.sendAll("catalogChanged", { version });
  return { version };
};
