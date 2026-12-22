// Ingreso without a session (CU-01; ADR-0031 §1–4, §8): Google's start and return, the fingerprint that unlocks the
// phone's session each day (RF-US-09), which by then does not pass the session check, and the computer's code
// (RF-US-02): its own channel, the phone reading it and approving it with the fingerprint
// (locked or not: that fingerprint unlocks it), and the computer going in. The Origin check still guards the
// actions (ADR-0043 §4); the failed attempts are limited per IP.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  approvalSchema,
  authenticationSchema,
  codeSecretSchema,
  codeWaitSchema,
  computerCodeSchema,
} from "@modules/signin/shared/schemas";
import { approveComputerCode, computerCodeOptions } from "./approveComputerCode";
import { newComputerCode, readComputerCode, waitComputerCode } from "./computerCodeSteps";
import { enterComputer } from "./enterComputer";
import { finishGoogle, startGoogle } from "./googleSignIn";
import { unlockOptions } from "./unlockOptions";
import { unlockSession } from "./unlockSession";

export const publicRoutes = new Hono<AppEnv>()
  .get("/google", startGoogle)
  .get("/google/callback", finishGoogle)
  .post("/fingerprint/options", async (c) => c.json(await unlockOptions(c)))
  .post("/fingerprint/unlock", async (c) =>
    c.json(await unlockSession(c, await validBody(c, authenticationSchema))),
  )
  .post("/qr/new", async (c) => c.json(await newComputerCode(c)))
  .post("/qr/wait", async (c) => c.json(await waitComputerCode(c, await validBody(c, codeWaitSchema))))
  .post("/qr/read", async (c) =>
    c.json(await readComputerCode(c, (await validBody(c, computerCodeSchema)).code)),
  )
  .post("/qr/options", async (c) =>
    c.json(await computerCodeOptions(c, (await validBody(c, computerCodeSchema)).code)),
  )
  .post("/qr/approve", async (c) => c.json(await approveComputerCode(c, await validBody(c, approvalSchema))))
  .post("/qr/enter", async (c) =>
    c.json(await enterComputer(c, (await validBody(c, codeSecretSchema)).secret)),
  );
