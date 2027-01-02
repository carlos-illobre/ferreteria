// The return of «Conectar Google Drive» (CU-20 «conectar», RF-CF-08, ADR-0048 §3.2 to §3.5): the code is traded with
// Google on the server, and Drive is connected only with the verified account of the owner (OWNER_EMAIL) or of another
// SuperAdministrador (driveAccount), once each, drive.file and a refresh token. The tokens of any other account are given
// back to Google; with one of these, a grant that cannot be used is only dropped, since giving it back would end the
// account's whole grant, the connection already kept included. Either way nothing is saved and everything stays as it was. Then the folder, the token in
// data/secrets/ (out of the database, so never in a copy) and the notice for everyone with backups.view.
import type { Kysely } from "kysely";
import type { DriveConnectResult } from "@shared/backup/types";
import { openNotice } from "@backend/app/openNotice";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";
import type { BackupConfig } from "./backupConfig";
import type { DriveConnectChecks } from "./driveConnectStates";
import { drivePlace, type DrivePlace } from "./drivePlace";
import { changeDrive, tokenNameOf } from "./drives";
import { ensureDriveFolder } from "./driveFolder";
import { driveGoogle, type DriveGrant } from "./driveGoogle";
import { driveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import type { DriveDeps } from "./drive/driveFetch";
import { personName } from "@backend/app/personName";

export interface DriveReturn {
  db: Kysely<Database>;
  config: BackupConfig;
  deps: DriveDeps;
  filesDir: string;
  now: Date;
  // Who started it, for the notice.
  userId: string;
  currentUrl: URL;
  checks: DriveConnectChecks;
}

// Whether the folder is ready; Drive unreachable or refusing is not connecting. Anything else is a fault of the app.
const isFolderReady = (r: DriveReturn, place: DrivePlace, accessToken: string): Promise<boolean> => {
  const { db, config, now, deps } = r;
  const drive = driveClient({ ...deps, token: accessToken });
  return ensureDriveFolder({ db, config, now, drive, ...place }).then(
    () => true,
    (error: unknown) => {
      if (error instanceof DriveError) return false;
      throw error;
    },
  );
};

// Why this grant does not connect Drive, or the refresh token to keep once its folder is ready.
type Verdict = { refused: DriveConnectResult } | { refreshToken: string; slot: number };

const verdictOf = async (r: DriveReturn, grant: DriveGrant): Promise<Verdict> => {
  const place = await drivePlace({ ...r, ownerEmail: r.config.ownerEmail, email: grant.email });
  if ("refused" in place) return place;
  if (!grant.refreshToken || !grant.hasDriveFile) return { refused: "notConnected" };
  const isReady = await isFolderReady(r, place, grant.accessToken);
  return isReady ? { refreshToken: grant.refreshToken, slot: place.slot } : { refused: "notConnected" };
};

// An account that may not keep the copies gets its grant back; that of one that may is only dropped.
const refuse = async (
  r: DriveReturn,
  grant: DriveGrant,
  refused: DriveConnectResult,
): Promise<DriveConnectResult> => {
  if (refused === "otherAccount") await driveGoogle.revoke(r.deps, grant.refreshToken ?? grant.accessToken);
  return refused;
};

const keep = async (
  r: DriveReturn,
  { refreshToken, slot }: { refreshToken: string; slot: number },
): Promise<DriveConnectResult> => {
  await writeSecret(secretsDirOf(r.filesDir), tokenNameOf(slot), refreshToken);
  await changeDrive(r.db, slot, { connected_at: r.now.toISOString(), cut_at: null });
  const who = await personName(r.db, r.userId);
  await openNotice(r.db, { kind: "backupDriveConnected", params: { who, drive: slot }, now: r.now });
  return "connected";
};

const settle = async (r: DriveReturn, grant: DriveGrant): Promise<DriveConnectResult> => {
  const verdict = await verdictOf(r, grant);
  return "refused" in verdict ? refuse(r, grant, verdict.refused) : keep(r, verdict);
};

// One at a time, from the place it takes to its token: two at once would take the same.
let turn: Promise<unknown> = Promise.resolve();

const inTurn = <Result>(act: () => Promise<Result>): Promise<Result> => {
  const mine = turn.then(act);
  turn = mine.catch(() => undefined);
  return mine;
};

export const finishDriveConnect = async (r: DriveReturn): Promise<DriveConnectResult> => {
  const grant = await driveGoogle
    .exchange({ client: r.config.client, fetch: r.deps.fetch, currentUrl: r.currentUrl, checks: r.checks })
    .catch(() => undefined);
  return grant ? inTurn(() => settle(r, grant)) : "notConnected";
};
