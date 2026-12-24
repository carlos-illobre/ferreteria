// What the server needs for the copies (ADR-0048 §2 capa 2, §3; CU-20 «sin configurar»; ADR-0047 §9): the app's name
// (BACKUP_APP, kebab-case like the folders) and environment (BACKUP_ENVIRONMENT) from the installer, the owner's
// account (OWNER_EMAIL, the anchor of the SuperAdministrador) and the sign-in's Google client. Missing any of them,
// the copies are not configured. All from the server's env; none is ever shown nor logged.
import * as v from "valibot";
import {
  backupEnvironmentOf,
  isPreproduction,
  type BackupEnvironment,
} from "@shared/backup/backupEnvironment";
import { ApiError } from "@modules/request-guard/server/apiError";

export interface BackupConfig {
  app: string;
  environment: BackupEnvironment;
  // Lowercase, as the sign-in compares Google's verified email.
  ownerEmail: string;
  client: { id: string; secret: string };
}

type Env = Record<string, string | undefined>;

const appSchema = v.pipe(v.string(), v.maxLength(50), v.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/));
const emailSchema = v.pipe(v.string(), v.trim(), v.email(), v.toLowerCase());
const filled = v.pipe(v.string(), v.trim(), v.nonEmpty());
const envSchema = v.object({
  BACKUP_APP: appSchema,
  OWNER_EMAIL: emailSchema,
  GOOGLE_CLIENT_ID: filled,
  GOOGLE_CLIENT_SECRET: filled,
});

// null: the copies are not configured on this server.
export const backupConfigOf = (env: Env): BackupConfig | null => {
  const parsed = v.safeParse(envSchema, env);
  const environment = backupEnvironmentOf(env["BACKUP_ENVIRONMENT"]);
  if (!parsed.success || environment === null) return null;
  const { BACKUP_APP, OWNER_EMAIL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = parsed.output;
  return {
    app: BACKUP_APP,
    environment,
    ownerEmail: OWNER_EMAIL,
    client: { id: GOOGLE_CLIENT_ID, secret: GOOGLE_CLIENT_SECRET },
  };
};

// Preproduction makes no copies (RF-CF-23, ADR-0057 §5): it has nothing to connect, copy nor set.
export const isWithoutCopies = (env: Env): boolean => isPreproduction(env["BACKUP_ENVIRONMENT"]);

// Neither production nor tests (preproduction, or an unknown environment): the copies are closed, and a Drive token
// has no reason to be there (RF-CF-23; S7 SRV-3).
export const isClosedToCopies = (env: Env): boolean =>
  backupEnvironmentOf(env["BACKUP_ENVIRONMENT"]) === null;

// For an action that needs them: without the copies configured, or in an environment without copies, the screen
// offers none of them.
export const configuredBackups = (env: Env): BackupConfig => {
  if (isWithoutCopies(env))
    throw new ApiError(409, "environment_without_copies", "This environment makes no copies.");
  const config = backupConfigOf(env);
  if (!config)
    throw new ApiError(503, "backups_unconfigured", "The copies are not configured on this server.");
  return config;
};
