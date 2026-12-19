// Ingreso with a session (CU-01; ADR-0031 §2–3): who is signed in, the phone's fingerprint registered after its
// first sign-in with Google, and «Salir».
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import { registrationSchema } from "@shared/login/schemas";
import { accountOf } from "./accountOf";
import { fingerprintOptions } from "./fingerprintOptions";
import { saveFingerprint } from "./saveFingerprint";
import { signOut } from "./signOut";

export const routes = new Hono<AppEnv>()
  .get("/account", allow.signedIn, async (c) => c.json(await accountOf(c)))
  .post("/fingerprint/new", allow.signedIn, async (c) => c.json(await fingerprintOptions(c)))
  .post("/fingerprint/save", allow.signedIn, async (c) =>
    c.json(await saveFingerprint(c, await validBody(c, registrationSchema))),
  )
  .post("/signOut", allow.signedIn, async (c) => c.json(await signOut(c)));
