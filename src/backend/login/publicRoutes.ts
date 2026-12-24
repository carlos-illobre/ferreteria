// Ingreso without a session (CU-01; ADR-0031 §1–4, §8): Google's start and return, the fingerprint that unlocks the
// phone's session each day (RF-US-09), which by then does not pass the session check, and the computer's code
// (RF-US-02): its own channel, the phone reading it and approving it with the fingerprint
// (locked or not: that fingerprint unlocks it), and the computer going in. The Origin check still guards the
// actions (ADR-0043 §4); the failed attempts are limited per IP. Coming in, unlocking, approving and confirming go
// to the audit (RF-AU-09, RF-AU-10): the sign-in module leaves the session in the context, so an account nobody let
// in leaves nothing. And which installation this is (RF-CF-21; S7 UI-5): one of three words. Asking for a challenge, a code or Google's address is a step, not an action.
import { Hono } from "hono";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { installationNow } from "@backend/app/installationNow";
import { signin } from "@backend/app/signin";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  approvalSchema,
  authenticationSchema,
  codeSecretSchema,
  codeWaitSchema,
  computerCodeSchema,
} from "@modules/signin/shared/schemas";
import type { InstallationAnswer } from "@shared/login/types";
import { auditGoogleReturn } from "./auditGoogleReturn";

export const publicRoutes = new Hono<AppEnv>()
  .get("/installation", (c) => c.json<InstallationAnswer>({ installation: installationNow() }))
  .get("/google", (c) => signin.startGoogle(c))
  .get("/google/callback", audit("login.signedInGoogle"), async (c) =>
    auditGoogleReturn(await signin.finishGoogle(c)),
  )
  .post("/fingerprint/options", async (c) => c.json(await signin.unlockOptions(c)))
  .post("/fingerprint/unlock", audit("login.unlocked"), async (c) =>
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
  .post("/qr/approve", audit("login.computerApproved"), async (c) =>
    c.json(await signin.approveComputerCode(c, await validBody(c, approvalSchema))),
  )
  .post("/qr/enter", audit("login.signedInQr"), async (c) =>
    c.json(await signin.enterComputer(c, (await validBody(c, codeSecretSchema)).secret)),
  );
