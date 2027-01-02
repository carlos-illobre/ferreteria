// RF-CF-31, RF-CF-13, ADR-0048 §16: a Google Drive that stops getting the copies is told once each time it happens, whatever failed
// before, and one that is up to date says nothing old.
import { expect, it } from "vitest";
import { drivesShown } from "./drivesShown";
import { keptCopies } from "./keptCopies";
import { addSupplier } from "./copyFixtures";
import { copyAt, openTypes, twoDrives, type TwoDrives } from "./severalDrivesFixtures";

const missedTold = async (bench: TwoDrives): Promise<number> =>
  (await openTypes(bench)).filter(([type]) => type === "backupDriveMissed").length;
const problemOfSecond = async (bench: TwoDrives): Promise<string | null | undefined> => {
  const asked = {
    app: "ferrebress",
    environment: "pruebas" as const,
    now: bench.context.clock(),
    slots: [1, 2],
  };
  const shown = await drivesShown(bench.db, { ...asked, files: await keptCopies(bench.db) });
  return shown[1]?.problem;
};

it("RF-CF-31: both down for a copy, then one comes back: the other is told", async () => {
  const bench = await twoDrives();
  bench.drive.full = bench.second.full = true;
  await copyAt(bench, "15:00");
  expect(await missedTold(bench)).toBe(0);
  bench.drive.full = false;
  await copyAt(bench, "17:00");
  expect(await missedTold(bench)).toBe(1);
  await addSupplier(bench, "a");
  await copyAt(bench, "19:00");
  expect(await missedTold(bench)).toBe(1);
});

it("RF-CF-31: connected again after Google cut it, what fails next is told", async () => {
  const bench = await twoDrives();
  bench.second.full = true;
  await copyAt(bench, "15:00");
  expect(await missedTold(bench)).toBe(1);
  await bench.db.updateTable("backup_drive_more").set({ connected_at: "2026-12-16T16:00:00.000Z" }).execute();
  await addSupplier(bench, "a");
  await copyAt(bench, "17:00");
  expect(await missedTold(bench)).toBe(2);
});

it("RF-CF-31: one that got the last copy later is up to date: no old problem, and the next failure is told", async () => {
  const bench = await twoDrives();
  await copyAt(bench, "13:00");
  bench.second.full = true;
  await addSupplier(bench, "b");
  await copyAt(bench, "15:00");
  // Telling it was a change: this one is new, and the next misses it without any.
  await copyAt(bench, "17:00");
  await copyAt(bench, "18:00");
  bench.second.full = false;
  expect(await copyAt(bench, "19:00")).toBe("unchanged");
  expect(await problemOfSecond(bench)).toBeNull();
  const told = await missedTold(bench);
  bench.second.full = true;
  await addSupplier(bench, "a");
  await copyAt(bench, "21:00");
  expect([await missedTold(bench), await problemOfSecond(bench)]).toEqual([
    told + 1,
    "No hay lugar en Google Drive.",
  ]);
});

it("RF-CF-31: unreachable for a moment with nothing new, it is up to date once it answers", async () => {
  const bench = await twoDrives();
  await copyAt(bench, "15:00");
  bench.second.fail("network", { times: 4, on: "oauth2" });
  await copyAt(bench, "17:00");
  expect(await problemOfSecond(bench)).toBe("No se pudo llegar a Google Drive.");
  await copyAt(bench, "19:00");
  await copyAt(bench, "21:00");
  expect(await problemOfSecond(bench)).toBeNull();
});
