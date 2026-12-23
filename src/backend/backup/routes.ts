// Copias de seguridad, with a session (CU-20, ADR-0048 §3; permisos.md backups.manage, exclusive and with confirm,
// RF-US-29): connecting and disconnecting Google Drive. The return from Google is a GET that acts: it reads no
// confirmation, since only a confirmed start of this same session left the state it needs.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { allow } from "@backend/app/access";
import { driveConnect } from "./driveConnect";

export const routes = new Hono<AppEnv>()
  .post("/drive/connect", allow("backups.manage"), async (c) => c.json(await driveConnect.start(c)))
  .get("/drive/callback", allow("backups.manage"), async (c) =>
    c.redirect(`/admin?drive=${await driveConnect.finish(c)}`),
  )
  .post("/drive/disconnect", allow("backups.manage"), async (c) => c.json(await driveConnect.disconnect(c)));
