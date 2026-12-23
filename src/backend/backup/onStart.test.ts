// RF-CF-07, ADR-0048 §4: with every file there the start changes nothing; run twice, the second changes nothing more;
// and it runs before Planillas retries its pending sheets, which reads their files.
import { rmSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureModules } from "@backend/app/featureModules";
import { shopHoursChanged } from "@backend/app/shopHoursChanged";
import { seededApp } from "@backend/app/seededApp";
import { examplePhoto } from "@backend/reading/examplePhoto";
import { backupTimer } from "./backupTimer";
import { everyKind, lose, snapshot, started } from "./missingFilesFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a database with its files (RF-CF-07)", () => {
  it("RF-CF-07: with every file on disk, nothing changes and nothing is logged", async () => {
    const app = await seededApp();
    await everyKind(app);
    const before = await snapshot(app);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    await started(app);
    expect(await snapshot(app)).toEqual(before);
    expect(log).not.toHaveBeenCalled();
  });

  it("RF-CF-07: run twice, the second start changes nothing more", async () => {
    const app = await seededApp();
    const [photo, thumb, logo, shot, reading, ...sheets] = await everyKind(app);
    for (const hash of [photo, thumb, logo, shot, reading]) lose(app, hash as string);
    for (const hash of sheets) lose(app, hash, "csv");
    rmSync(examplePhoto(app.filesDir, "example-1"));
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    await started(app);
    const once = await snapshot(app);
    await started(app);
    expect(await snapshot(app)).toEqual(once);
  });
});

it("RF-CF-07: the backups' start task runs first, before Planillas retries its pending sheets", () => {
  const order = Object.keys(featureModules.onStart);
  expect(order.indexOf("../backup/onStart.ts")).toBeLessThan(order.indexOf("../lists/onStart.ts"));
  // Only Administración's copy of its public settings from env goes before: it touches no file (ADR-0049 §4).
  expect(order.slice(0, order.indexOf("../backup/onStart.ts"))).toEqual(["../admin/onStart.ts"]);
});

it("RF-CF-09: after the start, a change of the shop's hours arms the copies' timer again", async () => {
  const app = await seededApp();
  const rearm = vi.spyOn(backupTimer, "rearm").mockResolvedValue();
  await started(app);
  shopHoursChanged.emit();
  expect(rearm).toHaveBeenCalledTimes(1);
});
