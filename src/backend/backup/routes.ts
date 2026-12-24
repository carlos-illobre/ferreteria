// Copias de seguridad, with a session (CU-20, ADR-0048 §3 and §8; permisos.md backups.manage, exclusive and with
// confirm, RF-US-29): the state of the copies, saving their settings, a copy now, and connecting and disconnecting
// Google Drive. The return from Google is a GET that acts: it reads no confirmation, since only a confirmed start of
// this same session left the state it needs. Each action is audited (ADR-0048 §11.9); asking for Google's address is
// only a step of connecting, audited where it ends.
import { Hono } from "hono";
import { validBody } from "@modules/request-guard/server/validBody";
import { saveBackupSettingsSchema } from "@shared/backup/schemas";
import type { AppEnv } from "@backend/app/appEnv";
import { allow } from "@backend/app/access";
import { audit } from "@backend/app/audit";
import { backupOf } from "./backupOf";
import { copyNow } from "./copyNow";
import { driveConnect } from "./driveConnect";
import { saveBackupSettings } from "./saveBackupSettings";

export const routes = new Hono<AppEnv>()
  .get("/backups", allow("backups.manage"), async (c) => c.json(await backupOf(c)))
  .post(
    "/settings",
    allow("backups.manage"),
    audit("backup.settingsSaved", { edits: ["param"] }),
    async (c) => c.json(await saveBackupSettings(c, await validBody(c, saveBackupSettingsSchema))),
  )
  .post("/copyNow", allow("backups.manage"), audit("backup.copyAsked"), async (c) => c.json(await copyNow(c)))
  .post("/drive/connect", allow("backups.manage"), async (c) => c.json(await driveConnect.start(c)))
  .get("/drive/callback", allow("backups.manage"), audit("backup.driveConnected"), async (c) =>
    c.redirect(`/admin?drive=${await driveConnect.finish(c)}`),
  )
  .post("/drive/disconnect", allow("backups.manage"), audit("backup.driveDisconnected"), async (c) =>
    c.json(await driveConnect.disconnect(c)),
  );
