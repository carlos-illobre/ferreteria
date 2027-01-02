// RF-CF-33, ADR-0048 §20: a prepared database takes the place of the one in use at the start, and the one of before comes back when the
// server does not start with it; with the process really killed before every step on the disk, no step loses either.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Sqlite from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { databaseOrder } from "./databaseOrder";
import { tempFolder } from "@backend/app/tempFolder";

const before = "tienda.db.before-20261216T150000Z";

const write = (file: string, text: string): Sqlite.Database => {
  const db = new Sqlite(file);
  db.pragma("journal_mode = WAL");
  db.exec("create table what (text text)");
  db.prepare("insert into what values (?)").run(text);
  return db;
};
const read = (file: string): unknown => {
  const db = new Sqlite(file, { fileMustExist: true });
  const found = db.prepare("select text from what").pluck().get();
  db.close();
  return found;
};

// The one in use was cut with its last change still in its -wal, as a process killed leaves it.
const world = (): string => {
  const source = join(tempFolder(), "tienda.db");
  const dbFile = join(tempFolder(), "tienda.db");
  const open = write(source, "la de antes");
  spawnSync("cp", [source, `${source}-wal`, `${source}-shm`, dirname(dbFile)]);
  open.close();
  write(databaseOrder.open(dbFile), "la copia").close();
  databaseOrder.give(dbFile, { before, about: { name: "copia" } });
  return dbFile;
};
const script = fileURLToPath(new URL("./databaseOrderKilled.mjs", import.meta.url));
const startKilledAt = (dbFile: string, step: number): boolean =>
  spawnSync(process.execPath, [script, dbFile, String(step)]).signal === "SIGKILL";

// Starts, killed at each step in turn, until one ends by itself.
const eachStep = (ready: () => string, check: (dbFile: string) => void): number => {
  for (let step = 1; ; step += 1) {
    const dbFile = ready();
    if (!startKilledAt(dbFile, step)) return step - 1;
    check(dbFile);
  }
};

describe("databaseOrder", () => {
  it("RF-CF-33: without an order nothing moves, and what was left half prepared goes", () => {
    const dbFile = join(tempFolder(), "tienda.db");
    write(dbFile, "la de antes").close();
    writeFileSync(databaseOrder.open(dbFile), "a medias");
    expect(databaseOrder.take(dbFile)).toBeNull();
    expect([read(dbFile), readdirSync(dirname(dbFile))]).toEqual(["la de antes", ["tienda.db"]]);
  });

  it("RF-CF-33: the start puts it in place, with the one of before whole beside it, and once it answers it is settled", () => {
    const dbFile = world();
    expect(databaseOrder.take(dbFile)).toBe("trying");
    databaseOrder.settle(dbFile);
    expect(databaseOrder.take(dbFile)).toBeNull();
    expect([read(dbFile), read(join(dirname(dbFile), before))]).toEqual(["la copia", "la de antes"]);
  });

  it("RF-CF-33: a second start without having answered brings the one of before back, and stays there", () => {
    const dbFile = world();
    databaseOrder.take(dbFile);
    write(join(dirname(dbFile), "otra.db"), "x").close();
    const inUse = new Sqlite(dbFile);
    inUse.exec("insert into what values ('a medias')");
    expect(databaseOrder.take(dbFile)).toBe("back");
    inUse.close();
    expect(databaseOrder.take(dbFile)).toBe("back");
    expect(read(dbFile)).toBe("la de antes");
    expect(existsSync(join(dirname(dbFile), before))).toBe(false);
  });

  it("RF-CF-33: killed at any step of putting it in place, the next start has one or the other, never half of one", () => {
    const steps = eachStep(world, (dbFile) => {
      const state = databaseOrder.take(dbFile);
      expect(read(dbFile)).toBe(state === "trying" ? "la copia" : "la de antes");
      if (state === "trying") expect(read(join(dirname(dbFile), before))).toBe("la de antes");
    });
    expect(steps).toBeGreaterThan(8);
  }, 60_000);

  it("RF-CF-33: killed at any step of going back, the next start has the one of before", () => {
    const tried = (): string => {
      const dbFile = world();
      databaseOrder.take(dbFile);
      return dbFile;
    };
    const steps = eachStep(tried, (dbFile) => {
      expect(databaseOrder.take(dbFile)).toBe("back");
      expect(read(dbFile)).toBe("la de antes");
    });
    expect(steps).toBeGreaterThan(8);
  }, 60_000);

  it("RF-CF-33: only a database whole in its one file is given", () => {
    const dbFile = join(tempFolder(), "tienda.db");
    write(dbFile, "la de antes").close();
    const ready = databaseOrder.open(dbFile);
    expect(() => databaseOrder.give(dbFile, { before, about: null })).toThrow("not ready");
    const open = write(ready, "la copia");
    expect(() => databaseOrder.give(dbFile, { before, about: null })).toThrow("not ready");
    open.close();
  });

  it("RF-CF-33: an order that cannot be read is none; without a database in use nothing starts", () => {
    const dbFile = world();
    const order = join(dirname(dbFile), ".recover", "order.json");
    writeFileSync(order, "{");
    expect(databaseOrder.read(dbFile)).toBeNull();
    spawnSync("mv", [dbFile, `${dbFile}.otra`]);
    expect(() => databaseOrder.take(dbFile)).toThrow("cannot be read");
  });
});
