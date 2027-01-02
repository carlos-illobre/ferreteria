// Tests only (RF-CF-34): of the random walk: what is offered to be restored can be, and gives the very database that was copied
// (wholeCopy checks its sum); and, once nobody touched them by hand since the last good copy, every copy that counts as
// kept is offered. Looked at with a client of its own: what fails at the invented Google is for the server.
import { tempFolder } from "@backend/app/tempFolder";
import { isIncremental, manifestNameOf, wholeNameOf } from "./copyNames";
import { driveClient, type DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";
import { fakeDrive, fakeDriveDeps, type FakeDrive } from "./drive/driveFixtures";
import type { Walk } from "./filesWalkSteps";
import { keptCopies } from "./keptCopies";
import { restoreCopies, type RestoreCopy } from "./restoreCopies";
import { wholeCopy } from "./wholeCopy";

const looking = ({ files }: FakeDrive): DriveClient => {
  const clean = fakeDrive();
  clean.files = files;
  return driveClient({ ...fakeDriveDeps(clean), token: clean.accessToken });
};

const folder = tempFolder;
// Each pair of an incremental one and its full one, as they are now, once.
const known = new Map<string, string[]>();

const problemOf = async (
  { drive, files }: { drive: DriveClient; files: readonly DriveFile[] },
  { copy, manifest }: RestoreCopy["places"][number],
): Promise<string[]> => {
  const full = files.find(({ name }) => name === copy.appProperties["base"]);
  const key = `${copy.sha256Checksum} ${full?.sha256Checksum}`;
  const seen = known.get(key);
  if (seen !== undefined) return seen;
  const taking = { drive, files, copy, manifest, sha256: null, workDir: folder(), maxBytes: 100_000_000 };
  const whole = await wholeCopy(taking);
  const problem = [whole].filter((one) => typeof one === "string");
  known.set(key, problem);
  return problem;
};

const badIn = async (
  walk: Walk,
  { slot, fake, folderId }: { slot: number; fake: FakeDrive; folderId: string },
  isSettled: boolean,
): Promise<string[]> => {
  const drive = looking(fake);
  const files = await drive.list(folderId);
  const offered = restoreCopies({ app: "ferrebress", environment: "pruebas" }, [{ slot, files }]);
  const places = offered.flatMap((copy) => copy.places).filter(({ copy }) => isIncremental(copy.name));
  const bad: string[] = [];
  for (const place of places) bad.push(...(await problemOf({ drive, files }, place)));
  const names = new Set(offered.map(({ name }) => name));
  const kept = (await keptCopies(walk.db)).filter((copy) => copy.slot === slot);
  // One whose .json never got there is taken for a copy after a restore, until the retention takes it out.
  const isSent = (name: string): boolean => files.some((file) => file.name === manifestNameOf(name));
  const notOffered = kept
    .map(({ fileName }) => fileName)
    .filter((name) => isSent(name) && !names.has(wholeNameOf(name)));
  return [...bad, ...(isSettled ? notOffered : [])];
};

export const badCopies = async (walk: Walk, { isSettled }: { isSettled: boolean }): Promise<string[]> => [
  ...(await badIn(walk, { slot: 1, fake: walk.drive, folderId: walk.folderId }, isSettled)),
  ...(await badIn(walk, { slot: 2, fake: walk.second, folderId: walk.secondFolderId }, isSettled)),
];

// A copy just told as good can be restored from some Drive.
export const isLastGood = async (walk: Walk): Promise<boolean> => {
  const last = await walk.db
    .selectFrom("backup_run")
    .select("file_name")
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .orderBy("started_at", "desc")
    .executeTakeFirst();
  const folders = [
    { slot: 1, files: await looking(walk.drive).list(walk.folderId) },
    { slot: 2, files: await looking(walk.second).list(walk.secondFolderId) },
  ];
  const offered = restoreCopies({ app: "ferrebress", environment: "pruebas" }, folders);
  return offered.some(({ name }) => name === wholeNameOf(String(last?.file_name)));
};
