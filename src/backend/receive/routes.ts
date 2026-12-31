// Recepción (CU-13, RF-CO-02, RF-CO-07, RF-CO-08, ADR-0028, ADR-0030 §2, ADR-0034): the screen, reading a delivery
// note's photo, confirming it, and the photo any screen of the computer asks the user's phone for (RF-GE-19).
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { accountCap } from "@backend/app/accountCap";
import type { AppEnv } from "@backend/app/appEnv";
import { photoReadings } from "@backend/reading/photoReadings";
import { audit } from "@backend/app/audit";
import { photoPermissions } from "@backend/app/photoPermissions";
import { validBody } from "@modules/request-guard/server/validBody";
import { askPhotoSchema, photoAskSchema } from "@shared/phonePhoto/schemas";
import { saveReceivingSchema } from "@shared/receive/schemas";
import { securityLimits } from "@shared/security/securityLimits";
import { askPhoto } from "./askPhoto";
import { phonePhoto, photoClosed } from "./phonePhoto";
import { readNote } from "./readNote";
import { receiveScreen } from "./receiveScreen";
import { saveReceiving } from "./saveReceiving";

export const routes = new Hono<AppEnv>()
  .get("/receive", allow("receive.save"), async (c) => c.json(await receiveScreen(c.var)))
  .post("/read", allow("receive.save"), accountCap(photoReadings), async (c) => c.json(await readNote(c)))
  .post(
    "/save",
    allow("receive.save"),
    audit("receive.saved", { edits: ["receiving", "receiving_line"] }),
    async (c) => c.json(await saveReceiving(c, await validBody(c, saveReceivingSchema))),
  )
  // RF-GE-19: the photo of any screen that the computer asks the user's phone for. Here because Caddy takes a photo on
  // this path (deploy/site.caddy); each purpose asks for its own permission (phonePhoto.ts).
  .post("/askPhoto", allow.anyOf(...photoPermissions), async (c) =>
    c.json(await askPhoto(c, await validBody(c, askPhotoSchema))),
  )
  .post(
    "/phonePhoto",
    allow.anyOf(...photoPermissions),
    accountCap({ perHour: securityLimits.phonePhotosPerAccountHour }),
    async (c) => c.json(await phonePhoto(c)),
  )
  .post("/photoClosed", allow.anyOf(...photoPermissions), async (c) =>
    c.json(photoClosed(c, await validBody(c, photoAskSchema))),
  );
