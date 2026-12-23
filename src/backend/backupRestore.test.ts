// RF-CF-14, ADR-0048 §12 (plan C14): the built entry of the restore command runs with the server's env and database
// and answers with its exit status; without the copies configured it says so and touches nothing.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  process.exitCode = 0;
});

describe("backupRestore", () => {
  // It loads every migration the first time: slower than the default 5 s under a loaded machine.
  it("RF-CF-14: the entry answers through its exit status what the command said", async () => {
    vi.stubEnv("DB_FILE", join(mkdtempSync(join(tmpdir(), "ferrebress-restore-")), "ferrebress.db"));
    vi.stubEnv("BACKUP_APP", "");
    const said = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const argv = process.argv;
    process.argv = [argv[0] ?? "node", "backupRestore.js", "lista"];
    await import("./backupRestore");
    process.argv = argv;
    expect(process.exitCode).toBe(1);
    expect(said).toHaveBeenCalledWith(
      "Las copias no están configuradas en este servidor: falta BACKUP_APP o BACKUP_ENVIRONMENT.",
    );
  }, 20_000);
});
