// RF-CF-33, RF-US-29: recovering through the routes, as the screen does, on a server whose database is a file: «Volver atrás» to the database of
// before, without any Google Drive.
import { readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { nameAsLogo, nameAsProductPhoto } from "@backend/app/fileOwnerFixtures";
import { postJson } from "@backend/app/postJson";
import { holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { confirmByCode, confirmHere, registeredFingerprint } from "@backend/app/fingerprintFixtures";
import { serverRestart } from "@backend/app/serverRestart";
import { tempFolder } from "@backend/app/tempFolder";
import { testApp, type TestApp } from "@backend/app/testApp";
import { databaseStorage, vacuumInto } from "@backend/db/dialect";
import { seed } from "@backend/db/seed/common";
import type { RecoverData, RecoverState } from "@shared/backup/types";
import { copyEnv } from "./copyFixtures";
import { endRecovering } from "./recoverFixtures";
import { recovery } from "./recovery";

afterEach(endRecovering);

vi.mock("./freeSpace", () => ({
  freeSpacePercent: async () => 50,
  diskBytes: async () => ({ freeBytes: 50e9, totalBytes: 100e9 }),
}));

const id = "tienda.db.before-20261210T150000Z";

const server = async (): Promise<TestApp> => {
  const dbFile = join(tempFolder(), "tienda.db");
  const app = await testApp({ dbFile });
  for (const [name, value] of Object.entries(copyEnv)) vi.stubEnv(name, value);
  await seed(app.db, new Date("2026-12-10T15:00:00.000Z"));
  await nameAsProductPhoto(app, "f".repeat(64));
  await vacuumInto(app.db, join(dbFile, "..", id));
  await holdOnlySuperAdmin(app);
  await confirmedNow(app);
  return app;
};

const ask = async <Answer>(app: TestApp, path: string, body?: object): Promise<[number, Answer]> => {
  const response = await app.request(`/api/backup/recover${path}`, body && postJson(body));
  return [response.status, (await response.json()) as Answer];
};

it("RF-CF-33: it lists, prepares, asks for the word and ends the process", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const app = await server();
  const key = await registeredFingerprint(app);
  const exit = vi.fn();
  const ended = new Promise<number>((done) => exit.mockImplementation(done));
  serverRestart.use({ close: () => app.db.destroy(), exit });
  expect((await ask(app, "/copies"))[1]).toEqual([]);
  expect((await ask<RecoverData>(app, ""))[1].befores).toEqual([
    {
      id,
      when: "Jueves, 12:00",
      kind: null,
      isIncremental: false,
      drives: [],
      sizeBytes: expect.any(Number),
    },
  ]);
  expect((await ask<RecoverState>(app, "/prepare", { id }))[1].stage).toBe("preparing");
  await vi.waitFor(async () => expect((await ask<RecoverState>(app, ""))[1].stage).toBe("ready"));
  expect((await ask<RecoverState>(app, ""))[1].plan).toMatchObject({ id, missingFiles: 1 });
  // The confirmation of a moment ago does not serve, nor one that came before being asked.
  const go = { id, word: "RECUPERAR" };
  const refused = async (): Promise<string | undefined> => {
    const [, { code, step }] = await ask<{ code: string; step?: string }>(app, "/confirm", go);
    expect(code).toBe("confirm_needed");
    return step;
  };
  const before = await refused();
  const step = await refused();
  // Nor one given after being asked, but for something else, or for a step asked before.
  await confirmHere(app, key);
  const again = await refused();
  await confirmHere(app, key, before);
  const last = await refused();
  expect(new Set([before, step, again, last]).size).toBe(4);
  await confirmHere(app, key, last);
  expect((await ask(app, "/confirm", { id, word: "recuperar" }))[0]).toBe(400);
  // Used once, also for an action that was refused.
  await confirmHere(app, key, await refused());
  await nameAsLogo(app, "e".repeat(64));
  expect((await ask<RecoverState>(app, "/confirm", go))[1]).toMatchObject({
    ...{ stage: "ready", plan: { hasChanged: true, lost: ["1 cliente nuevo"] } },
  });
  const logged = await app.db
    .selectFrom("audit_entry")
    .select("outcome_code")
    .where("type", "=", "backup.recovered")
    .execute();
  expect(logged).toContainEqual({ outcome_code: "recover_changed" });
  // With the phone that reads the computer's code.
  await confirmByCode(app, key, await refused());
  expect((await ask<RecoverState>(app, "/confirm", go))[1].stage).toBe("recovering");
  expect(await ended).toBe(75);
});

it("RF-CF-33: «Dejar todo como está» leaves nothing prepared", async () => {
  const app = await server();
  await ask(app, "/prepare", { id });
  await vi.waitFor(async () => expect((await ask<RecoverState>(app, ""))[1].stage).toBe("ready"));
  expect((await ask<RecoverState>(app, "/leave", {}))[1]).toMatchObject({
    stage: "idle",
    plan: null,
    problem: null,
  });
});

it("RF-CF-33: a database of before is deleted whole, only one of those, and not while one is being read", async () => {
  const app = await server();
  const dbFolder = dirname((await databaseStorage(app.db)).file);
  writeFileSync(join(dbFolder, `${id}-wal`), "x");
  const older = "tienda.db.before-20261201T150000Z";
  writeFileSync(join(dbFolder, older), "x");
  expect((await ask<RecoverData>(app, ""))[1].befores.map((one) => one.id)).toEqual([id, older]);
  expect((await ask(app, "/deleteBefore", { id: older }))[0]).toBe(200);
  for (const other of ["tienda.db", "tienda.db.before-20200101T000000Z", "otra.db.before-20261210T150000Z"])
    expect([other, (await ask(app, "/deleteBefore", { id: other }))[0]]).toEqual([other, 409]);
  recovery.begin();
  expect((await ask<{ code: string }>(app, "/deleteBefore", { id }))[1].code).toBe("recover_busy");
  recovery.failed("");
  expect((await ask<RecoverData>(app, "/deleteBefore", { id }))[1].befores).toEqual([]);
  expect(readdirSync(dbFolder).filter((name) => name.includes("before"))).toEqual([]);
  expect(readdirSync(dbFolder)).toContain("tienda.db");
});
