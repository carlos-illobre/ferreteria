// Recepción (CU-13, RF-CO-02, RF-CO-07, RF-CO-08, ADR-0028, ADR-0030 §2, ADR-0034): the screen, reading a delivery
// note's photo, confirming it, and the photo the computer asks the user's phone for.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { events } from "@backend/app/events";
import { validBody } from "@modules/request-guard/server/validBody";
import { askPhotoSchema, saveReceivingSchema } from "@shared/receive/schemas";
import { phonePhoto } from "./phonePhoto";
import { readNote } from "./readNote";
import { receiveScreen } from "./receiveScreen";
import { saveReceiving } from "./saveReceiving";

export const routes = new Hono<AppEnv>()
  .get("/receive", allow("receive.save"), async (c) => c.json(await receiveScreen(c.var.db, c.var.clock())))
  .post("/read", allow("receive.save"), async (c) => c.json(await readNote(c)))
  .post(
    "/save",
    allow("receive.save"),
    audit("receive.saved", { edits: ["receiving", "receiving_line"] }),
    async (c) => c.json(await saveReceiving(c, await validBody(c, saveReceivingSchema))),
  )
  // ADR-0030 §2: the computer asks; the user's phone opens or closes its camera for it.
  .post("/askPhoto", allow("receive.save"), async (c) => {
    const ask = await validBody(c, askPhotoSchema);
    events.send(c.var.session.userId, "askPhoto", ask);
    return c.json(ask);
  })
  .post("/phonePhoto", allow("receive.save"), async (c) => c.json(await phonePhoto(c)));
