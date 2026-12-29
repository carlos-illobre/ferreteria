// What is done without internet and arrives later (CU-25, ADR-0060): the key of this sign-in, one entry sent, and the keys of
// earlier sign-ins closed. Anyone signed in: each operation asks for its own permission when it is recorded (RF-SC-04).
import { Hono } from "hono";
import { deviceKeyOf } from "@modules/offline-queue/server/deviceKeyOf";
import { sealedEntrySchema } from "@modules/offline-queue/shared/sealedEntrySchema";
import { validBody } from "@modules/request-guard/server/validBody";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { newId } from "@backend/app/newId";
import { closeKeysSchema } from "@shared/offline/schemas";
import { closeEarlierKeys } from "./closeEarlierKeys";
import { ownTables } from "@modules/offline-queue/server/ownTables";
import { signInOf } from "./signInOf";
import { sendEntry } from "./sendEntry";

export const routes = new Hono<AppEnv>()
  .get("/key", allow.signedIn, async (c) => {
    const [now, session] = [c.var.clock(), c.var.session];
    const id = newId(now);
    return c.json(
      await deviceKeyOf(
        ownTables(c.var.db),
        { userId: session.userId, signIn: signInOf(session) },
        { now, id },
      ),
    );
  })
  .post("/send", allow.signedIn, audit("offline.sent", { edits: ["sale"] }), async (c) =>
    c.json(await sendEntry(c, await validBody(c, sealedEntrySchema))),
  )
  .post("/close", allow.signedIn, async (c) =>
    c.json(await closeEarlierKeys(c, (await validBody(c, closeKeysSchema)).keyIds)),
  );
