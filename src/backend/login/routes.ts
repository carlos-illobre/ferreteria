// Ingreso with a session (CU-01; ADR-0031 §2–4): who is signed in, the phone's fingerprint registered after its
// first sign-in with Google, the phone approving the computer's code (RF-US-02), and «Salir».
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import { computerCodeSchema, registrationSchema } from "@shared/login/schemas";
import { accountOf } from "./accountOf";
import { approveComputerCode } from "./computerCodeSteps";
import { fingerprintOptions } from "./fingerprintOptions";
import { saveFingerprint } from "./saveFingerprint";
import { signOut } from "./signOut";

export const routes = new Hono<AppEnv>()
  .get("/account", async (c) => c.json(await accountOf(c)))
  .post("/fingerprint/new", async (c) => c.json(await fingerprintOptions(c)))
  .post("/fingerprint/save", async (c) =>
    c.json(await saveFingerprint(c, await validBody(c, registrationSchema))),
  )
  .post("/qr/approve", async (c) =>
    c.json(await approveComputerCode(c, (await validBody(c, computerCodeSchema)).code)),
  )
  .post("/signOut", async (c) => c.json(await signOut(c)));
