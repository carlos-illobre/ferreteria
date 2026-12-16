// Starting an instance (ADR-0041 §2): migrate, run the features' start tasks, then serve over HTTP.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FeatureModules } from "./featureModules";
import { startServer } from "./startServer";

const dataFile = (): string => join(mkdtempSync(join(tmpdir(), "ferrebress-")), "data", "ferrebress.db");
const config = (dbFile: string) => ({
  host: "127.0.0.1",
  port: 0,
  dbFile,
  staticDir: tmpdir(),
  version: "abc123",
});

describe("startServer", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("ADR-0041 §2: the start tasks run on the migrated database, before the first request", async () => {
    const seen: string[] = [];
    const modules: FeatureModules = {
      routes: {},
      publicRoutes: {},
      onStart: {
        "../probe/onStart.ts": {
          onStart: async ({ db, clock }) => {
            await db
              .insertInto("daily_run")
              .values({ day: "2026-12-16", started_at: clock().toISOString() })
              .execute();
            seen.push(...(await db.selectFrom("daily_run").select("day").execute()).map((run) => run.day));
          },
        },
      },
    };
    const server = await startServer(config(dataFile()), modules, () => new Date("2026-12-16T15:00:00.000Z"));
    expect(seen).toEqual(["2026-12-16"]);
    await server.close();
  });

  it("ADR-0041 §6: the built entry serves /api/health with the deployed commit and keeps the rest closed", async () => {
    vi.stubEnv("PORT", "0");
    vi.stubEnv("DB_FILE", dataFile());
    vi.stubEnv("VERSION", "abc123");
    const { mainServer } = await import("./main");
    const response = await fetch(`http://127.0.0.1:${mainServer.port}/api/health`);
    expect(await response.json()).toEqual({ version: "abc123" });
    expect((await fetch(`http://127.0.0.1:${mainServer.port}/api/sales/day`)).status).toBe(401);
    await mainServer.close();
  });
});
