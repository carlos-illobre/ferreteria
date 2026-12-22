// Tests only (plan C8): a test app whose person holds backups.manage and confirmed who acts (RF-US-29), named
// «Usuario de prueba», with Google and the server's env invented, and where its secrets are kept. The route tests
// keep data/secrets/ inside the app's own folder (vi.mock of secretsDirOf), so tests never share a token.
import { join } from "node:path";
import type { Kysely } from "kysely";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { readSecret } from "@backend/app/secretFiles";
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
  return { test, google: useFakeGoogle(consent, env), secretsDir: join(test.filesDir, "secrets") };
};

// The refresh token kept for Drive, if any.
export const savedToken = (secretsDir: string): Promise<string | undefined> =>
  readSecret(secretsDir, "drive-token", {});

// What everyone with backups.manage sees above «Copias de seguridad».
export const backupNotices = async (
  db: Kysely<Database>,
  now = new Date("2026-12-16T15:00:00Z"),
): Promise<string[]> =>
  (await noticesOf(db, { permissions: new Set(["backups.manage"]), now, places: ["backups"] })).map(
    ({ text }) => text,
  );
