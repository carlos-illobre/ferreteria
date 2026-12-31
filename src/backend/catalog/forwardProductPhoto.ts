// POST /api/catalog/productPhoto (RF-IN-11, RF-US-04, ADR-0030 §2, ADR-0026 §7): the photo the user's phone took for the
// computer, uploaded like any product's photo, is passed on to the user's open screens and not kept: the computer
// uploads it once the person confirms it.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import { events } from "@backend/app/events";
import { fileReaders } from "@backend/app/fileReaders";
import { uploadedHash } from "@backend/app/uploadedHash";
import { canAny } from "@modules/access/shared/can";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { ForwardProductPhoto } from "@shared/catalog/types";

// Deleting what a request names is safe: no row names it, and who gives a hash of its bytes with «Cambiar productos» has them.
// An image some row already names (the same content) goes only to whoever may see it there, and stays.
const takeUpload = async ({ var: seen }: Context<AppEnv>, file: string): Promise<string> => {
  const { db, filesDir, permissions } = seen;
  const hash = uploadedHash(filesDir, file) as string;
  const { readers } = await fileReaders(db, hash, "webp");
  if (readers.length > 0 && !canAny(permissions, readers))
    throw new ApiError(400, "file_not_found", "Upload the image first.");
  const photo = await readFile(join(filesDir, file));
  await deleteUnusedImages(db, filesDir, [hash]);
  return photo.toString("base64");
};

export const forwardProductPhoto = async (
  c: Context<AppEnv>,
  { id, file }: ForwardProductPhoto,
): Promise<{ id: string }> => {
  const photo = file === null ? null : await takeUpload(c, file);
  events.send(c.var.session.userId, "productPhoto", { id, photo });
  return { id };
};
