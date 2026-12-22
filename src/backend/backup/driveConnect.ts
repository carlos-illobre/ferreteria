// «Conectar Google Drive» and «Desconectar» on the request (CU-20, ADR-0048 §3.1 and §3.2, RF-US-29): the start, an action
// that asks to confirm who acts, answers Google's address and keeps its state with this session; the return comes
// from Google with the same session (its cookie is SameSite=Lax) to /api/backup/drive/callback, a return address of
// the sign-in's client, and ends on /admin?drive=<result>. Without the copies configured there is no start nor disconnecting (the screen
// offers neither).
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { BackupConnection, DriveConnectResult } from "@shared/backup/types";
import { ApiError } from "@modules/request-guard/server/apiError";
import { sessionCookie } from "@modules/signin/server/cookies";
import { hashToken } from "@modules/signin/server/hashToken";
import type { AppEnv } from "@backend/app/appEnv";
import { secretsDirOf } from "@backend/app/secretFiles";
import { backupConfigOf, type BackupConfig } from "./backupConfig";
import { disconnectDrive } from "./disconnectDrive";
import { driveConnectStates } from "./driveConnectStates";
import { driveGoogle } from "./driveGoogle";
import { finishDriveConnect } from "./finishDriveConnect";
import { readBackupSettings } from "./readBackupSettings";
import type { DriveDeps } from "./drive/driveFetch";

const callbackPath = "/api/backup/drive/callback";

// As the sign-in builds its own (ADR-0031 §1): HTTPS behind Caddy, plain HTTP only on localhost.
const callbackOf = (c: Context<AppEnv>): string => {
  const { host, hostname } = new URL(c.req.url);
  return `${hostname === "localhost" ? "http" : "https"}://${host}${callbackPath}`;
};

// The session this request carries; the guard already found it, so the cookie is there.
const tokenHashOf = (c: Context<AppEnv>): string => hashToken(getCookie(c, sessionCookie) as string);

const configured = (): BackupConfig => {
  const config = backupConfigOf(process.env);
  if (!config)
    throw new ApiError(503, "backups_unconfigured", "The copies are not configured on this server.");
  return config;
};

// Google, read when asked: the tests put an invented one in its place.
const depsOf = async (c: Context<AppEnv>, config: BackupConfig): Promise<DriveDeps> => ({
  fetch: (input, init) => fetch(input, init),
  settings: await readBackupSettings(c.var.db, config.environment),
});

const start = async (c: Context<AppEnv>): Promise<{ url: string }> => {
  const { url, checks } = await driveGoogle.consentUrl(configured().client, callbackOf(c));
  driveConnectStates.keep(checks, { tokenHash: tokenHashOf(c), now: c.var.clock() });
  return { url };
};

const finish = async (c: Context<AppEnv>): Promise<DriveConnectResult> => {
  const now = c.var.clock();
  const checks = driveConnectStates.take(c.req.query("state") ?? "", { tokenHash: tokenHashOf(c), now });
  const config = backupConfigOf(process.env);
  if (!checks || !config) return "notConnected";
  return finishDriveConnect({
    db: c.var.db,
    config,
    deps: await depsOf(c, config),
    secretsDir: secretsDirOf(c.var.filesDir),
    now,
    userId: c.var.session.userId,
    currentUrl: new URL(`${callbackOf(c)}?${new URL(c.req.url).searchParams}`),
    checks,
  });
};

const disconnect = async (c: Context<AppEnv>): Promise<{ connection: BackupConnection }> => {
  const { db, filesDir, session } = c.var;
  const deps = await depsOf(c, configured());
  return disconnectDrive({
    db,
    deps,
    secretsDir: secretsDirOf(filesDir),
    now: c.var.clock(),
    userId: session.userId,
  });
};

export const driveConnect = { start, finish, disconnect };
