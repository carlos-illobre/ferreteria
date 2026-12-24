// RF-CF-21 (S7 SRV-1): the server starts with an environment that is missing or misspelt (an installation from before
// it was asked for keeps working), and its log says so.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { startServer } from "./startServer";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// What the log says as an error when the server starts with that environment, and stops.
const loggedWith = async (environment: string | undefined): Promise<unknown[][]> => {
  vi.stubEnv("BACKUP_ENVIRONMENT", environment);
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const dbFile = join(mkdtempSync(join(tmpdir(), "ferrebress-")), "ferrebress.db");
  const config = { host: "127.0.0.1", port: 0, socket: undefined, dbFile, staticDir: tmpdir(), version: "v" };
  const server = await startServer(config, { routes: {}, publicRoutes: {}, onStart: {} }, () => new Date());
  await server.close();
  return log.mock.calls;
};

it.each([
  [undefined, "BACKUP_ENVIRONMENT is not set"],
  ["", 'BACKUP_ENVIRONMENT is ""'],
  ["preproduccion ", 'BACKUP_ENVIRONMENT is "preproduccion "'],
])(
  "RF-CF-21 (S7 SRV-1): it starts with the environment %j, and the log says it is wrong",
  async (value, said) => {
    expect(await loggedWith(value)).toEqual([[expect.stringContaining(said)]]);
  },
);

it.each(["produccion", "pruebas", "preproduccion"])(
  "RF-CF-21 (S7 SRV-1): in %s the log says nothing of the environment",
  async (value) => {
    expect(await loggedWith(value)).toEqual([]);
  },
);
