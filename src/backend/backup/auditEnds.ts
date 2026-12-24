// S4 SRV-5 (RF-AU-13, ADR-0050 §6 and §12): after each good copy, the ends of the activity's chain the last copies in
// Drive kept are compared with the database, where a change made on the server does not reach them: a history
// rewritten and rehashed from outside shows as «Registro cambiado por fuera de la aplicación». It uses the Drive
// session the copy already opened (nothing more is kept), only while Drive is connected; if Drive fails here, tidyDrive
// reports it like the rest of the tidying, and the next copy tries again.
import * as v from "valibot";
import type { AuditBrokenLink } from "@modules/audit/shared/types";
import { endBreak, type KeptEnd } from "@backend/app/auditChainCheck";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { CopyRun } from "./copyRun";
import { copyBaseName } from "./copyTarget";
import { copyNameOf } from "./driveCopies";
import type { DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";

// The last copies before this one; each .json is a few hundred bytes.
const endsCompared = 3;
const manifestMaxBytes = 64 * 1024;

const endSchema = v.object({
  createdAt: v.pipe(v.string(), v.isoTimestamp()),
  audit: v.object({
    seq: v.pipe(v.number(), v.integer(), v.minValue(0)),
    hash: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  }),
});

const endOf = (bytes: Buffer): KeptEnd | null => {
  try {
    const parsed = v.safeParse(endSchema, JSON.parse(String(bytes)));
    return parsed.success
      ? { ...parsed.output.audit, createdAt: new Date(parsed.output.createdAt).toISOString() }
      : null;
  } catch {
    return null;
  }
};

// This target's .json, newest first, without the one this run just sent.
const lastManifests = (run: CopyRun, listed: readonly DriveFile[]): DriveFile[] => {
  const own = `${copyBaseName(run.target, { kind: run.kind, at: run.startedAt })}.json`;
  const dated = listed
    .filter(({ name, size }) => name.endsWith(".json") && name !== own && size <= manifestMaxBytes)
    .flatMap((file) => {
      const copy = copyNameOf(run.target, file.name.replace(/\.json$/, ".db.gz"));
      return copy === null ? [] : [{ file, startedAt: copy.startedAt }];
    });
  return dated
    .sort((one, other) => other.startedAt.localeCompare(one.startedAt))
    .slice(0, endsCompared)
    .map(({ file }) => file);
};

const broken = async (run: CopyRun, drive: DriveClient, file: DriveFile): Promise<AuditBrokenLink | null> => {
  const end = endOf(await drive.download(file.id));
  return end === null ? null : endBreak(run.db, end);
};

export const compareAuditEnds = async (
  run: CopyRun,
  { drive, listed }: { drive: DriveClient; listed: readonly DriveFile[] },
): Promise<void> => {
  const links: AuditBrokenLink[] = [];
  for (const file of lastManifests(run, listed))
    links.push(...[await broken(run, drive, file)].filter((link) => link !== null));
  for (const { seq, at } of links)
    await openAnomaly(run.db, {
      ...{ type: "auditChainBroken", data: { seq, at }, key: String(seq) },
      ...{ subject: "Actividad", originId: null, userId: null, now: run.clock() },
    });
};
