// RF-VE-01, RF-CF-14, RF-CF-21, ADR-0029 §4 (S7 UI-3): the database's identifier, which the catalog's answers carry:
// the same while the database is, and another one once a copy takes its place, in production too.
import { copyFileSync, mkdtempSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { expect, it, vi } from "vitest";
import { openDatabase } from "@backend/db/dialect";
import type { CatalogChanges, FullCatalog } from "@shared/catalog/types";
import { databaseId } from "./databaseId";
import type { FeatureModules } from "./featureModules";
import { startServer } from "./startServer";
import { testApp } from "./testApp";

const noModules: FeatureModules = { routes: {}, publicRoutes: {}, onStart: {} };

const newFile = (): string => join(mkdtempSync(join(tmpdir(), "ferrebress-")), "ferrebress.db");

// Its identifier once the server started on it and stopped.
const startedOn = async (dbFile: string): Promise<string> => {
  vi.stubEnv("BACKUP_ENVIRONMENT", "produccion");
  const config = { host: "127.0.0.1", port: 0, socket: undefined, dbFile, staticDir: tmpdir(), version: "v" };
  await (await startServer(config, noModules, () => new Date("2026-12-16T15:00:00.000Z"))).close();
  vi.unstubAllEnvs();
  const db = openDatabase(dbFile);
  const id = await databaseId(db);
  await db.destroy();
  return id;
};

it("ADR-0029 §4 (S7 UI-3): a restart or a new version keeps it: nobody downloads the catalog again for that", async () => {
  const file = newFile();
  expect(await startedOn(file)).toBe(await startedOn(file));
});

it("ADR-0029 §4 (S7 UI-3): each new database has its own", async () => {
  expect(await startedOn(newFile())).not.toBe(await startedOn(newFile()));
});

// The three ways a file takes the database's place: `desde-archivo` and a copy of Drive, going back to the version
// before (switch.sh) and moving to another machine (data-copy.sh). They all write a new file.
it("RF-CF-14 (S7 UI-3): a copy put in its place, even of the same database, has another one", async () => {
  const file = newFile();
  const before = await startedOn(file);
  copyFileSync(file, `${file}.ready`);
  renameSync(`${file}.ready`, file);
  expect(await startedOn(file)).not.toBe(before);
});

it("ADR-0029 §2 and §4 (S7 UI-3): the changes and the whole catalog carry it", async () => {
  const { db, request } = await testApp();
  const id = await databaseId(db);
  const changes = (await (await request("/api/catalog/changes?since=0")).json()) as CatalogChanges;
  const full = await (await request("/api/catalog/full")).arrayBuffer();
  expect(changes.databaseId).toBe(id);
  expect((JSON.parse(String(gunzipSync(full))) as FullCatalog).databaseId).toBe(id);
});
