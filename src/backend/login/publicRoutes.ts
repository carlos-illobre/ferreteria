// Ingreso without a session (CU-01; ADR-0031 §1–3, §8): Google's start and return, and the fingerprint that
// unlocks the phone's session each day (RF-US-09), which by then does not pass the session check. The Origin
// check still guards the actions (ADR-0043 §4); the failed attempts are limited per IP.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import { authenticationSchema } from "@shared/login/schemas";
import { finishGoogle, startGoogle } from "./googleSignIn";
import { unlockOptions } from "./unlockOptions";
import { unlockSession } from "./unlockSession";

export const publicRoutes = new Hono<AppEnv>()
  .get("/google", startGoogle)
  .get("/google/callback", finishGoogle)
  .post("/fingerprint/options", async (c) => c.json(await unlockOptions(c)))
  .post("/fingerprint/unlock", async (c) =>
    c.json(await unlockSession(c, await validBody(c, authenticationSchema))),
  );
