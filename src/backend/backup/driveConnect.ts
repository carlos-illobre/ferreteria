// «Conectar Google Drive» and «Desconectar» on the request (CU-20, ADR-0048 §3.1 and §3.2, RF-US-29): the start, an action
// that asks to confirm who acts, answers Google's address and keeps its state with this session; the return comes
// from Google with the same session (its cookie is SameSite=Lax) to /api/backup/drive/callback, a return address of
// the sign-in's client, and ends on /backups?drive=<result>. Without the copies configured there is no start nor disconnecting (the screen
// offers neither); where the copies are closed, disconnecting only forgets a token left there (S7 SRV-3).
import type { Context } from "hono";
import type { BackupConnection, DriveConnectResult } from "@shared/backup/types";
import { driveSlots } from "@shared/backup/driveSlots";
import { ApiError } from "@modules/request-guard/server/apiError";
import { siteOrigin } from "@modules/signin/server/siteOrigin";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { signin } from "@backend/app/signin";
import { backupConfigOf, configuredBackups, isClosedToCopies, type BackupConfig } from "./backupConfig";
import { disconnectDrive } from "./disconnectDrive";
import { connectedSlots } from "./drives";
import { driveConnectStates } from "./driveConnectStates";
import { driveGoogle } from "./driveGoogle";
import { finishDriveConnect } from "./finishDriveConnect";
import { forgetDriveTokens } from "./forgetStrayDrive";
import { readBackupSettings } from "./readBackupSettings";
import type { DriveDeps } from "./drive/driveFetch";

const callbackPath = "/api/backup/drive/callback";

// On the site's own origin, as the sign-in's return (ADR-0031 §1).
const callbackOf = (c: Context<AppEnv>): string => `${siteOrigin(c).origin}${callbackPath}`;

// The session this request carries (the guard already found it).
const { tokenHashOf } = signin;

const configured = (): BackupConfig => configuredBackups(process.env);

// Google, read when asked: the tests put an invented one in its place.
const depsOf = async (c: Context<AppEnv>, config: BackupConfig): Promise<DriveDeps> => ({
  fetch: (input, init) => fetch(input, init),
  settings: await readBackupSettings(c.var.db, config.environment),
});

const start = async (c: Context<AppEnv>): Promise<{ url: string }> => {
  // RF-CF-31: the screen does not offer one more than fit.
  if ((await connectedSlots(c.var.filesDir)).length >= driveSlots.length)
    throw new ApiError(409, "drives_full", "Every place for a Google Drive is taken.");
  const { url, checks } = await driveGoogle.consentUrl(configured().client, callbackOf(c));
  driveConnectStates.keep(checks, { tokenHash: tokenHashOf(c), now: c.var.clock() });
  return { url };
};

const connect = async (c: Context<AppEnv>): Promise<DriveConnectResult | "notStarted"> => {
  const now = c.var.clock();
  const checks = driveConnectStates.take(c.req.query("state") ?? "", { tokenHash: tokenHashOf(c), now });
  const config = backupConfigOf(process.env);
  if (!checks) return "notStarted";
  if (!config) return "notConnected";
  return finishDriveConnect({
    db: c.var.db,
    config,
    deps: await depsOf(c, config),
    filesDir: c.var.filesDir,
    now,
    userId: c.var.session.userId,
    currentUrl: new URL(`${callbackOf(c)}?${new URL(c.req.url).searchParams}`),
    checks,
  });
};

// The return redirects whatever happened: its audit is told when Drive was not connected (RF-AU-10).
// Without a start of this session it is no action of theirs, only a link somebody opened: nothing is written (S4 SRV-13).
const refusals = {
  otherAccount: "other_account",
  sameAccount: "same_account",
  noPlace: "no_place",
  notConnected: "not_connected",
  notStarted: "drive_not_started",
} as const;

const finish = async (c: Context<AppEnv>): Promise<DriveConnectResult> => {
  const result = await connect(c);
  if (result !== "connected") auditSummary({ rejected: refusals[result] });
  return result === "notStarted" ? "notConnected" : result;
};

const disconnect = async (c: Context<AppEnv>, slot: number): Promise<{ connection: BackupConnection }> => {
  const { db, filesDir, session } = c.var;
  if (isClosedToCopies(process.env)) {
    await forgetDriveTokens(filesDir);
    return { connection: "disconnected" };
  }
  const deps = await depsOf(c, configured());
  return disconnectDrive({
    db,
    deps,
    filesDir,
    now: c.var.clock(),
    userId: session.userId,
    slot,
  });
};

export const driveConnect = { start, finish, disconnect };
