// POST /api/receive/phonePhoto (CU-13 step 1, ADR-0030 §2, ADR-0026 §1): the photo of a delivery note the user's
// phone took for the computer, already shrunk to WebP, passed on to the user's open screens; the one open on
// Recepción reads it. Nothing is stored: the reading keeps the photo only once it is read.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import { raiseBodyLimit } from "@modules/request-guard/server/bodyLimit";
import type { AppEnv } from "@backend/app/appEnv";
import { events } from "@backend/app/events";
import { fileKinds } from "@backend/app/fileKinds";

export const phonePhoto = async (c: Context<AppEnv>): Promise<{ bytes: number }> => {
  raiseBodyLimit(c, fileKinds.webp.maxBytes);
  const photo = new Uint8Array(await c.req.arrayBuffer());
  if (!fileKinds.webp.matches(photo))
    throw new ApiError(415, "file_type_not_accepted", "This kind of file is not accepted here.");
  events.send(c.var.session.userId, "deliveryPhoto", { photo: Buffer.from(photo).toString("base64") });
  return { bytes: photo.byteLength };
};
