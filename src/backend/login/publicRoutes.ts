// Ingreso without a session (CU-01; ADR-0031 §1–4, §8): Google's start and return, the fingerprint that unlocks the
// phone's session each day (RF-US-09), which by then does not pass the session check, and the computer's code
// (RF-US-02): its own channel, the phone reading it and approving it with the fingerprint
// (locked or not: that fingerprint unlocks it), and the computer going in; or a
// computer already in, whose person the phone confirms or not (RF-US-29). The Origin check still guards the
// actions (ADR-0043 §4); the failed attempts are limited per IP. Coming in, unlocking, approving and confirming go
// to the audit (RF-AU-09, RF-AU-10): the sign-in module leaves the session in the context, so an account nobody let
// in leaves nothing. And which installation this is (RF-CF-21; S7 UI-5): one of three words. Asking for a challenge, a code or Google's address is a step, not an
// action; reading a code too.
import { Hono } from "hono";
import { audit, auditSummary } from "@backend/app/audit";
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

export const publicRoutes = new Hono<AppEnv>()
  .get("/installation", (c) => c.json<InstallationAnswer>({ installation: installationNow() }))
  .get("/google", (c) => signin.startGoogle(c))
  .get("/google/callback", audit("login.signedInGoogle"), (c) => signin.finishGoogle(c))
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
  .post("/qr/approve", audit("login.computerApproved"), async (c) => {
    const approved = await signin.approveComputerCode(c, await validBody(c, approvalSchema));
    // The same fingerprint signed the phone in: the activity says both.
    if (approved.phone === "entered") auditSummary({ type: "login.phoneAndComputer" });
    return c.json(approved);
  })
  .post("/qr/confirm", audit("login.computerConfirmed"), async (c) =>
    c.json(await signin.approveConfirmCode(c, await validBody(c, approvalSchema))),
  )
  // RF-US-06: a phone connected to a computer already in: only the phone comes in.
  .post("/qr/connect", audit("login.phoneConnected"), async (c) =>
    c.json(await signin.approveConnectCode(c, await validBody(c, approvalSchema))),
  )
  // RF-AU-10: «No, cancelar» on the phone is a confirmation not made.
  .post("/qr/refuse", audit("login.computerConfirmed"), async (c) => {
    const { code } = await validBody(c, computerCodeSchema);
    const answer = await signin.refuseConfirmCode(c, code);
    auditSummary({ rejected: "confirm_refused" });
    return c.json(answer);
  })
  .post("/qr/enter", audit("login.signedInQr"), async (c) =>
    c.json(await signin.enterComputer(c, (await validBody(c, codeSecretSchema)).secret)),
  );
