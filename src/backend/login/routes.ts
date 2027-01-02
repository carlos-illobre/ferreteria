// Ingreso with a session (CU-01; ADR-0031 §2–3): who is signed in, the phone's fingerprint registered after its
// first sign-in with Google, the fingerprint again before a change of power (RF-US-29; on a computer, the code its
// phone confirms: the phone's side is in publicRoutes.ts), «Cancelar» on that
// request, and «Salir». What each person did goes to the audit (RF-AU-09, RF-AU-10, ADR-0050 §4); asking for a
// challenge or for a code is a step of the action, which is audited where it ends.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { audit, auditSummary } from "@backend/app/audit";
import { signin } from "@backend/app/signin";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  authenticationSchema,
  confirmStepSchema,
  registrationSchema,
  signOutSchema,
} from "@modules/signin/shared/schemas";
import { accountOf } from "./accountOf";

export const routes = new Hono<AppEnv>()
  .get("/account", allow.signedIn, async (c) => c.json(await accountOf(c)))
  .post("/fingerprint/new", allow.signedIn, async (c) => c.json(await signin.fingerprintOptions(c)))
  .post("/fingerprint/save", allow.signedIn, audit("login.fingerprintSaved"), async (c) =>
    c.json(await signin.saveFingerprint(c, await validBody(c, registrationSchema))),
  )
  .post("/confirm/options", allow.signedIn, async (c) =>
    c.json(await signin.confirmOptions(c, (await validBody(c, confirmStepSchema)).step)),
  )
  .post("/confirm/fingerprint", allow.signedIn, audit("login.confirmedFingerprint"), async (c) =>
    c.json(await signin.confirmByFingerprint(c, await validBody(c, authenticationSchema))),
  )
  // RF-US-06: this computer's code to connect a phone; the phone's side is in publicRoutes.ts.
  .post("/connect/code", allow.signedIn, async (c) => c.json(await signin.newConnectCode(c)))
  .post("/confirm/code", allow.signedIn, async (c) =>
    c.json(await signin.newConfirmCode(c, (await validBody(c, confirmStepSchema)).step)),
  )
  // RF-AU-10: «Cancelar» on the request to confirm is a confirmation not made.
  .post("/confirm/cancelled", allow.signedIn, audit("login.confirmCancelled"), (c) => {
    auditSummary({ rejected: "confirm_cancelled" });
    return c.json({ isCancelled: true });
  })
  .post("/signOut", allow.signedIn, audit("login.signedOut"), async (c) =>
    c.json(await signin.signOut(c, (await validBody(c, signOutSchema)).ref)),
  );
