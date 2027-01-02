// RF-CF-31, ADR-0048 §16: two people connecting their Google Drives at the same moment each get a place of their own.
import { afterEach, expect, it, vi } from "vitest";
import { readSecret } from "@backend/app/secretFiles";
import { disconnect, drivesWorld } from "./connectSecondFixtures";
import { addSuperAdmin } from "./severalDrivesFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("RF-CF-31: the second starts while the first is making its folder: two places, two tokens", async () => {
  const { test, google, secretsDir, connect } = await drivesWorld();
  // Both places had another account before, no longer connected: either may be taken.
  await connect("super3@ejemplo.com");
  await connect("super4@ejemplo.com");
  for (const drive of [2, 3]) await disconnect(test, drive);
  await addSuperAdmin(test.db, "super-5", "super5@ejemplo.com");
  const { fetch } = google;
  let second: Promise<string> | null = null;
  vi.stubGlobal("fetch", async (...args: Parameters<typeof fetch>) => {
    if (!second && String(args[0]).includes("/drive/v3/files")) {
      second = connect("super5@ejemplo.com");
      // The first goes on once the other did all it can meanwhile.
      for (let turn = 0; turn < 300; turn += 1) await new Promise((next) => setImmediate(next));
    }
    return fetch(...args);
  });
  expect(await connect("super2@ejemplo.com")).toBe("connected");
  expect(await second).toBe("connected");
  for (const name of ["drive-token-2", "drive-token-3"] as const)
    expect(await readSecret(secretsDir, name, {})).toBeDefined();
});
