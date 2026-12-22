// Ingreso without a session (CU-01; ADR-0031 §1–4, §8): Google's start and return, the fingerprint that unlocks the
// phone's session each day (RF-US-09), which by then does not pass the session check, and the computer's code
// (RF-US-02): its own channel, the phone reading it and approving it with the fingerprint
// (locked or not: that fingerprint unlocks it), and the computer going in. The Origin check still guards the
// actions (ADR-0043 §4); the failed attempts are limited per IP.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { signin } from "@backend/app/signin";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  approvalSchema,
  authenticationSchema,
  codeSecretSchema,
  codeWaitSchema,
  computerCodeSchema,
} from "@modules/signin/shared/schemas";

export const publicRoutes = new Hono<AppEnv>()
  .get("/google", (c) => signin.startGoogle(c))
  .get("/google/callback", (c) => signin.finishGoogle(c))
  .post("/fingerprint/options", async (c) => c.json(await signin.unlockOptions(c)))
  .post("/fingerprint/unlock", async (c) =>
    c.json(await signin.unlockSession(c, await validBody(c, authenticationSchema))),
  )
  .post("/qr/new", async (c) => c.json(await signin.newComputerCode(c)))
  .post("/qr/wait", async (c) => c.json(await signin.waitComputerCode(c, await validBody(c, codeWaitSchema))))
  .post("/qr/read", async (c) =>
    c.json(await signin.readComputerCode(c, (await validBody(c, computerCodeSchema)).code)),
  )
  .post("/qr/options", async (c) =>
    c.json(await signin.computerCodeOptions(c, (await validBody(c, computerCodeSchema)).code)),
  )
  .post("/qr/approve", async (c) =>
    c.json(await signin.approveComputerCode(c, await validBody(c, approvalSchema))),
  )
  .post("/qr/enter", async (c) =>
    c.json(await signin.enterComputer(c, (await validBody(c, codeSecretSchema)).secret)),
  );
