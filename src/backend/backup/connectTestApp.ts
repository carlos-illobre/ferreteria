// Tests only (plan C8): a test app whose person holds backups.view and confirmed who acts (RF-US-29), named
// «Usuario de prueba», with Google and the server's env invented, and where its secrets are kept (the app's own
// data/secrets/, so tests never share a token).
import type { Kysely } from "kysely";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { deleteSecret, readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { Database } from "@backend/db/schema";
import { useFakeGoogle, type FakeGoogle, type GoogleConsent } from "./driveConnectFixtures";

export interface ConnectTest {
  test: TestApp;
  google: FakeGoogle;
  secretsDir: string;
}

export const connectTestApp = async (
  consent: GoogleConsent = {},
  env?: Record<string, string>,
): Promise<ConnectTest> => {
  const test = await testApp();
  await confirmedNow(test);
  await test.db.updateTable("authorized_user").set({ name: "Usuario de prueba" }).execute();
  return { test, google: useFakeGoogle(consent, env), secretsDir: secretsDirOf(test.filesDir) };
};

// The refresh token kept for Drive, if any.
export const savedToken = (secretsDir: string): Promise<string | undefined> =>
  readSecret(secretsDir, "drive-token", {});

// Google cut it, or somebody disconnected it: it can be connected again (§3.5).
export const forgetToken = (secretsDir: string): Promise<void> => deleteSecret(secretsDir, "drive-token");

// What everyone with backups.view sees above «Copias de seguridad».
export const backupNotices = async (
  db: Kysely<Database>,
  now = new Date("2026-12-16T15:00:00Z"),
): Promise<string[]> =>
  (await noticesOf(db, { permissions: new Set(["backups.view"]), now, places: ["backups"] })).map(
    ({ text }) => text,
  );
