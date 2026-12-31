// POST /api/receive/phonePhoto?id=…&purpose=… (RF-GE-19, RF-US-04, ADR-0030 §2, ADR-0026 §1): the photo the user's phone
// took for the computer, already shrunk to WebP, passed on to the user's open screens; the one that made that ask uses
// it. It may show third parties' data: nothing is stored nor logged here (RNF-01); the screen's own request keeps what it keeps.
import type { Context } from "hono";
import * as v from "valibot";
import { ApiError } from "@modules/request-guard/server/apiError";
import { raiseBodyLimit } from "@modules/request-guard/server/bodyLimit";
import type { AppEnv } from "@backend/app/appEnv";
import { events } from "@backend/app/events";
import { fileKinds } from "@backend/app/fileKinds";
import { photoAskSchema } from "@shared/phonePhoto/schemas";
import type { PhotoAskId } from "@shared/phonePhoto/types";
import { mustTakePhoto } from "./mustTakePhoto";

const askOf = (c: Context<AppEnv>): PhotoAskId => {
  const ask = v.safeParse(photoAskSchema, c.req.query());
  if (!ask.success) throw new ApiError(400, "invalid_ask", "Which ask the photo is for is missing.");
  mustTakePhoto(c, ask.output.purpose);
  return ask.output;
};

export const phonePhoto = async (c: Context<AppEnv>): Promise<{ bytes: number }> => {
  raiseBodyLimit(c, fileKinds.webp.maxBytes);
  const ask = askOf(c);
  const photo = new Uint8Array(await c.req.arrayBuffer());
  if (!fileKinds.webp.matches(photo))
    throw new ApiError(415, "file_type_not_accepted", "This kind of file is not accepted here.");
  events.send(c.var.session.userId, "phonePhoto", { ...ask, photo: Buffer.from(photo).toString("base64") });
  return { bytes: photo.byteLength };
};

// The phone's camera was closed without a photo: the computer is told.
export const photoClosed = (c: Context<AppEnv>, ask: PhotoAskId): PhotoAskId => {
  mustTakePhoto(c, ask.purpose);
  events.send(c.var.session.userId, "phonePhoto", { ...ask, photo: null });
  return ask;
};
