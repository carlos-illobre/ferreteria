// Ingreso with a session (CU-01; ADR-0031 §2–3): who is signed in, the phone's fingerprint registered after its
// first sign-in with Google, the fingerprint or Google again before a change of power (RF-US-29) and «Salir».
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { signin } from "@backend/app/signin";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  authenticationSchema,
  googleConfirmSchema,
  registrationSchema,
} from "@modules/signin/shared/schemas";
import { accountOf } from "./accountOf";
import { confirmByFingerprint, confirmOptions } from "./confirmFingerprint";
import { fingerprintOptions } from "./fingerprintOptions";
import { startConfirm } from "./googleConfirm";
import { saveFingerprint } from "./saveFingerprint";

export const routes = new Hono<AppEnv>()
  .get("/account", allow.signedIn, async (c) => c.json(await accountOf(c)))
  .post("/fingerprint/new", allow.signedIn, async (c) => c.json(await fingerprintOptions(c)))
  .post("/fingerprint/save", allow.signedIn, async (c) =>
    c.json(await saveFingerprint(c, await validBody(c, registrationSchema))),
  )
  .post("/confirm/options", allow.signedIn, async (c) => c.json(await confirmOptions(c)))
  .post("/confirm/fingerprint", allow.signedIn, async (c) =>
    c.json(await confirmByFingerprint(c, await validBody(c, authenticationSchema))),
  )
  .post("/confirm/google", allow.signedIn, async (c) =>
    c.json(await startConfirm(c, (await validBody(c, googleConfirmSchema)).back)),
  )
  .post("/signOut", allow.signedIn, async (c) => c.json(await signin.signOut(c)));
