// Copias de seguridad, with a session (CU-20, ADR-0048 §3 and §8; permisos.md: seeing them, and one permission for
// each action, with confirm, RF-US-29): the state of the copies, saving their settings, a copy now, and connecting and disconnecting
// Google Drive; and recovering a copy (RF-CF-33). The return from Google is a GET that acts: it reads no confirmation, since only a confirmed start of
// this same session left the state it needs. Each action is audited (ADR-0048 §11.9); asking for Google's address is
// only a step of connecting, audited where it ends.
import { Hono } from "hono";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  confirmRecoverSchema,
  disconnectDriveSchema,
  deleteBeforeSchema,
  prepareRecoverSchema,
  saveBackupSettingsSchema,
} from "@shared/backup/schemas";
import type { AppEnv } from "@backend/app/appEnv";
import { allow } from "@backend/app/access";
import { audit, auditSummary } from "@backend/app/audit";
import { backupOf } from "./backupOf";
import { confirmRecover } from "./confirmRecover";
import { copyNow } from "./copyNow";
import { driveConnect } from "./driveConnect";
import { ownConfirmation } from "./ownConfirmation";
import { leaveRecover, prepareRecover } from "./prepareRecover";
import { recoverCopies } from "./recoverCopies";
import { recoverData, removeBefore } from "./recoverData";
import { recoverRun } from "./recoverRun";
import { recovery } from "./recovery";
import { saveBackupSettings } from "./saveBackupSettings";

export const routes = new Hono<AppEnv>()
  .get("/backups", allow("backups.view"), async (c) => c.json(await backupOf(c)))
  .post(
    "/settings",
    allow("backups.settings"),
    audit("backup.settingsSaved", { edits: ["param"] }),
    async (c) => c.json(await saveBackupSettings(c, await validBody(c, saveBackupSettingsSchema))),
  )
  .post("/copyNow", allow("backups.copy"), audit("backup.copyAsked"), async (c) => c.json(await copyNow(c)))
  .post("/drive/connect", allow("backups.drives"), async (c) => c.json(await driveConnect.start(c)))
  .get("/drive/callback", allow("backups.drives"), audit("backup.driveConnected"), async (c) =>
    c.redirect(`/backups?drive=${await driveConnect.finish(c)}`),
  )
  .post("/drive/disconnect", allow("backups.drives"), audit("backup.driveDisconnected"), async (c) =>
    c.json(await driveConnect.disconnect(c, (await validBody(c, disconnectDriveSchema)).drive)),
  )
  // RF-CF-33: every one of these, only the SuperAdministrador.
  .get("/recover", allow("backups.restore"), async (c) => c.json(await recoverData(c)))
  .get("/recover/copies", allow("backups.restore"), async (c) => c.json(await recoverCopies(recoverRun(c))))
  .post("/recover/prepare", allow("backups.restore"), audit("backup.recoverPrepared"), async (c) => {
    await prepareRecover(c, (await validBody(c, prepareRecoverSchema)).id);
    return c.json(await recoverData(c));
  })
  .post("/recover/leave", allow("backups.restore"), audit("backup.recoverLeft"), async (c) => {
    await leaveRecover(c);
    return c.json(await recoverData(c));
  })
  .post("/recover/deleteBefore", allow("backups.restore"), audit("backup.beforeDeleted"), async (c) => {
    await removeBefore(c, (await validBody(c, deleteBeforeSchema)).id);
    return c.json(await recoverData(c));
  })
  // It asks for a confirmation of its own (ownConfirmation), not the one of a moment ago.
  .post(
    "/recover/confirm",
    allow.withoutConfirming("backups.restore"),
    audit("backup.recovered"),
    async (c) => {
      await ownConfirmation(c);
      await confirmRecover(c, (await validBody(c, confirmRecoverSchema)).id);
      if (recovery.state().stage !== "recovering") auditSummary({ rejected: "recover_changed" });
      return c.json(await recoverData(c));
    },
  );
