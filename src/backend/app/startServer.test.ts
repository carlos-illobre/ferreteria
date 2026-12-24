// Starting an instance (ADR-0041 §2): migrate, run the features' start tasks, then serve over HTTP, on TCP or on
// the Unix socket only the shared Caddy can open (ADR-0043 §3).
import { request } from "node:http";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openDatabase } from "@backend/db/dialect";
import type { FeatureModules } from "./featureModules";
import { startServer } from "./startServer";

const dataFile = (): string => join(mkdtempSync(join(tmpdir(), "ferrebress-")), "data", "ferrebress.db");
const config = (dbFile: string, socket?: string) => ({
  host: "127.0.0.1",
  port: 0,
  socket,
  dbFile,
  staticDir: tmpdir(),
  version: "abc123",
});

const noModules: FeatureModules = { routes: {}, publicRoutes: {}, onStart: {} };

describe("startServer", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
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

  it.each([
    [undefined, "BACKUP_ENVIRONMENT is not set"],
    ["", 'BACKUP_ENVIRONMENT is ""'],
    ["preproduccion ", 'BACKUP_ENVIRONMENT is "preproduccion "'],
  ])(
    "RF-CF-21 (S7 SRV-1): it starts with the environment %j, and the log says it is wrong",
    async (value, said) => {
      vi.stubEnv("BACKUP_ENVIRONMENT", value);
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const server = await startServer(config(dataFile()), noModules, () => new Date());
      await server.close();
      expect(log.mock.calls).toEqual([[expect.stringContaining(said)]]);
    },
  );

  it.each(["produccion", "pruebas", "preproduccion"])(
    "RF-CF-21 (S7 SRV-1): in %s the log says nothing of the environment",
    async (value) => {
      vi.stubEnv("BACKUP_ENVIRONMENT", value);
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const server = await startServer(config(dataFile()), noModules, () => new Date());
      await server.close();
      expect(log).not.toHaveBeenCalled();
    },
  );

  it("ADR-0043 §3: on a socket it replaces a stale one, lets its group connect (660) and serves there", async () => {
    const socket = join(mkdtempSync(join(tmpdir(), "ferrebress-socket-")), "http.sock");
    // A socket a killed run left behind: the path exists, nobody serves it.
    const stale = createServer().listen(socket);
    await new Promise((listening) => stale.once("listening", listening));
    stale.unref();
    const server = await startServer(config(dataFile(), socket), noModules, () => new Date());
    const body = await new Promise<string>((answered) => {
      request({ socketPath: socket, path: "/api/health" }, (response) => {
        response.setEncoding("utf8");
        response.on("data", answered);
      }).end();
    });
    expect([server.port, statSync(socket).mode & 0o777, body]).toEqual([
      undefined,
      0o660,
      '{"version":"abc123"}',
    ]);
    await server.close();
  });

  it("ADR-0043 §3: a file that is not a socket is never removed: the start fails", async () => {
    const socket = join(mkdtempSync(join(tmpdir(), "ferrebress-socket-")), "http.sock");
    writeFileSync(socket, "kept");
    await expect(startServer(config(dataFile(), socket), noModules, () => new Date())).rejects.toThrow(
      "EADDRINUSE",
    );
    expect(statSync(socket).isFile()).toBe(true);
  });

  // It loads the whole server (every feature) the first time: slower than the default 5 s under a loaded machine.
  it("ADR-0041 §6, ADR-0024 §3: the built entry serves /api/health with the deployed commit, keeps the rest closed and records a SIGTERM as an orderly stop", async () => {
    const dbFile = dataFile();
    vi.stubEnv("PORT", "0");
    vi.stubEnv("DB_FILE", dbFile);
    vi.stubEnv("VERSION", "abc123");
    const { mainServer } = await import("./main");
    const response = await fetch(`http://127.0.0.1:${String(mainServer.port)}/api/health`);
    expect(await response.json()).toEqual({ version: "abc123" });
    expect((await fetch(`http://127.0.0.1:${String(mainServer.port)}/api/sales/day`)).status).toBe(401);
    // The stop is awaited as it happens: a wait of a fixed time ran out on a busy machine.
    const close = vi.spyOn(mainServer, "close");
    process.emit("SIGTERM");
    await close.mock.results[0]?.value;
    const db = openDatabase(dbFile);
    expect(await db.selectFrom("server_run").select("stopped_at").executeTakeFirst()).not.toEqual({
      stopped_at: null,
    });
    await db.destroy();
  }, 20_000);
});
