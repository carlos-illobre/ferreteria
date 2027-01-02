// RF-CF-33, RF-US-29: recovering through the routes, as the screen does, on a server whose database is a file: «Volver atrás» to the database of
// before, without any Google Drive.
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { nameAsProductPhoto } from "@backend/app/fileOwnerFixtures";
import { postJson } from "@backend/app/postJson";
import { holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { serverRestart } from "@backend/app/serverRestart";
import { tempFolder } from "@backend/app/tempFolder";
import { testApp, type TestApp } from "@backend/app/testApp";
import { vacuumInto } from "@backend/db/dialect";
import { seed } from "@backend/db/seed/common";
import type { RecoverState } from "@shared/backup/types";
import { copyEnv } from "./copyFixtures";
import { endRecovering } from "./recoverFixtures";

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
  const exit = vi.fn();
  const ended = new Promise<number>((done) => exit.mockImplementation(done));
  serverRestart.use({ close: () => app.db.destroy(), exit });
  expect((await ask<{ id: string }[]>(app, "/copies"))[1].map((copy) => copy.id)).toEqual([id]);
  expect((await ask<RecoverState>(app, "/prepare", { id }))[1].stage).toBe("preparing");
  await vi.waitFor(async () => expect((await ask<RecoverState>(app, ""))[1].stage).toBe("ready"));
  expect((await ask<RecoverState>(app, ""))[1].plan).toMatchObject({ id, missingFiles: 1 });
  expect((await ask(app, "/confirm", { id, word: "recuperar" }))[0]).toBe(400);
  expect((await ask<RecoverState>(app, "/confirm", { id, word: "RECUPERAR" }))[1].stage).toBe("recovering");
  expect(await ended).toBe(75);
});

it("RF-CF-33: «Dejar todo como está» leaves nothing prepared", async () => {
  const app = await server();
  await ask(app, "/prepare", { id });
  await vi.waitFor(async () => expect((await ask<RecoverState>(app, ""))[1].stage).toBe("ready"));
  expect((await ask<RecoverState>(app, "/leave", {}))[1]).toEqual({
    stage: "idle",
    plan: null,
    problem: null,
  });
});
