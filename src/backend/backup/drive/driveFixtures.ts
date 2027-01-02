// Tests only (plan C7, used by C8 to C16): an invented Google, never the real one. OAuth's refresh of the access token
// and the parts of Drive v3 the copies use, as drive.file shows them (ADR-0048 §2, capa 1): folders, the resumable
// upload, listing in pages, metadata with checksums, downloading, the trash and the space used. `fail` and the
// switches break it on purpose. Every token, id and secret is made up.
import type { DriveDeps, DriveSettings } from "./driveFetch";
import { driveRefusal, fakeDriveFiles, reply, type FakeDriveFile } from "./fakeDriveFiles";

export const fakeGoogleEnv = {
  GOOGLE_CLIENT_ID: "cliente-de-prueba.apps.example",
  GOOGLE_CLIENT_SECRET: "secreto-de-prueba",
};
export const fakeRefreshToken = "refresco-de-prueba";
export const fakeAccessToken = "acceso-de-prueba";

// C5's initial tries and waits (fakeDriveDeps never really waits), with parts of 1 MiB so a small copy goes in
// several.
export const driveTestSettings: DriveSettings = {
  backupDriveTries: 3,
  backupRetrySeconds: 2,
  backupDriveTimeoutSeconds: 60,
  backupUploadPartMebibytes: 1,
};

// What Google answers instead, once each: no answer at all, or an HTTP status; only for addresses that contain `on`.
type Failure = { answer: "network" | number; on: string };

export interface FakeDrive {
  fetch: typeof fetch;
  files: Map<string, FakeDriveFile>;
  // Every request, as «METHOD address».
  calls: string[];
  fail(answer: Failure["answer"], options?: { times?: number; on?: string }): void;
  // The owner took the access away: the refresh answers invalid_grant.
  revoked: boolean;
  full: boolean;
  // Drive keeps a byte different from the one sent.
  changesUploads: boolean;
  reportsSha256: boolean;
  // An account with unlimited space.
  isUnlimited: boolean;
  // Its account's tokens.
  refreshToken: string;
  accessToken: string;
}

const refresh = (drive: FakeDrive, body: URLSearchParams): Response => {
  const isClient =
    body.get("client_id") === fakeGoogleEnv.GOOGLE_CLIENT_ID &&
    body.get("client_secret") === fakeGoogleEnv.GOOGLE_CLIENT_SECRET;
  if (!isClient) return reply(401, { error: "invalid_client" });
  if (drive.revoked || body.get("refresh_token") !== drive.refreshToken)
    return reply(400, { error: "invalid_grant" });
  return reply(200, { access_token: drive.accessToken, expires_in: 3599, token_type: "Bearer" });
};

const failureOf = (failures: Failure[], url: string): Failure | undefined => {
  const index = failures.findIndex(({ on }) => url.includes(on));
  return index === -1 ? undefined : failures.splice(index, 1)[0];
};

const failed = ({ answer }: Failure): Response => {
  if (answer === "network") throw new TypeError("fetch failed");
  return reply(answer, {});
};

const isSigned = (drive: FakeDrive, init: RequestInit): boolean =>
  new Headers(init.headers).get("authorization") === `Bearer ${drive.accessToken}`;

interface Answering {
  drive: FakeDrive;
  failure: Failure | undefined;
  answer(url: URL, init: RequestInit): Response;
}

const answerOf = ({ drive, failure, answer }: Answering, url: string, init: RequestInit): Response => {
  if (failure) return failed(failure);
  if (url === "https://oauth2.googleapis.com/token") return refresh(drive, init.body as URLSearchParams);
  return isSigned(drive, init) ? answer(new URL(url), init) : driveRefusal(401, "authError");
};

// Another account's, with its own tokens (RF-CF-31).
export const fakeDrive = (account = ""): FakeDrive => {
  const failures: Failure[] = [];
  const drive: FakeDrive = {
    files: new Map(),
    calls: [],
    revoked: false,
    full: false,
    changesUploads: false,
    reportsSha256: true,
    isUnlimited: false,
    refreshToken: `${fakeRefreshToken}${account}`,
    accessToken: `${fakeAccessToken}${account}`,
    fail: (answer, { times = 1, on = "" } = {}) => {
      failures.push(...Array.from({ length: times }, () => ({ answer, on })));
    },
    fetch: async (input, init = {}) => {
      const url = String(input);
      drive.calls.push(`${init.method ?? "GET"} ${url}`);
      return answerOf({ drive, failure: failureOf(failures, url), answer: files.answer }, url, init);
    },
  };
  const files = fakeDriveFiles(drive);
  return drive;
};

// What the client needs to reach the invented Drive; each wait asked for is kept in `waits`, and none waits.
export const fakeDriveDeps = (drive: FakeDrive, waits: number[] = []): DriveDeps => ({
  fetch: drive.fetch,
  settings: driveTestSettings,
  wait: async (ms) => {
    waits.push(ms);
  },
});
