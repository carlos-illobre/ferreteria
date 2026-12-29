// The business Gmail, with a session (CU-28, RF-CR-04, ADR-0062 §2; permisos.md secrets.manage, exclusive and with confirm, RF-US-29): its state, the keys of its own Google project,
// connecting, disconnecting and «Probar». The return from Google is a GET that acts: it reads no confirmation, since only a confirmed start of this same session left the
// state it needs. Sending for a use is that use's own route.
import { Hono } from "hono";
import { validBody } from "@modules/request-guard/server/validBody";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { mailUses } from "@shared/mail/mailUses";
import { saveMailClientSchema } from "@shared/mail/schemas";
import { disconnectMail } from "./disconnectMail";
import { mailConnect } from "./mailConnect";
import { mailOf } from "./mailOf";
import { saveMailClient } from "./saveMailClient";
import { testMail } from "./testMail";

export const routes = new Hono<AppEnv>()
  .get("/mail", allow("secrets.manage"), async (c) => c.json(await mailOf(c)))
  .post(
    "/client",
    allow("secrets.manage"),
    audit("mail.clientSaved", { edits: ["public_setting"] }),
    async (c) => c.json(await saveMailClient(c, await validBody(c, saveMailClientSchema))),
  )
  .post("/connect", allow("secrets.manage"), async (c) => c.json(await mailConnect.start(c)))
  .get("/callback", allow("secrets.manage"), audit("mail.connected"), async (c) =>
    c.redirect(`/secrets?mail=${await mailConnect.finish(c)}`),
  )
  .post("/disconnect", allow("secrets.manage"), audit("mail.disconnected"), async (c) =>
    c.json(await disconnectMail(c)),
  )
  .post("/test", allow(mailUses.test.permission), audit("mail.tested", { edits: ["mail"] }), async (c) =>
    c.json(await testMail(c)),
  );
