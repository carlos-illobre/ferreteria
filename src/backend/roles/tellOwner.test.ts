// S1f, ADR-0032 §4: a notice for the owner's phone is one whole file in OWNER_NOTICES (onStart.test.ts checks the
// text); without that folder nothing is written, and a folder that cannot be used is logged, never thrown.
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tellOwner } from "./tellOwner";

const now = new Date("2026-12-16T15:00:00.000Z");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("tellOwner", () => {
  it("S1f: two notices are two .txt files, none left half written", async () => {
    const notices = join(mkdtempSync(join(tmpdir(), "n-")), "notices");
    vi.stubEnv("OWNER_NOTICES", notices);
    await tellOwner("uno", now);
    await tellOwner("dos", now);
    expect(readdirSync(notices).map((name) => name.replace(/^[0-9a-f-]{36}/, "<id>"))).toEqual([
      "<id>.txt",
      "<id>.txt",
    ]);
  });

  it.each([[undefined], [""]])("S1f: without OWNER_NOTICES (%j) nothing is written", async (value) => {
    vi.stubEnv("OWNER_NOTICES", value);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await tellOwner("uno", now);
    expect(error).not.toHaveBeenCalled();
  });

  it("S1f: a folder that cannot be used is logged and nothing is thrown", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "n-")), "file");
    writeFileSync(file, "");
    vi.stubEnv("OWNER_NOTICES", file);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await tellOwner("uno", now);
    expect(error.mock.calls).toEqual([
      ["Aviso al dueño: no se pudo dejar para el teléfono; queda solo en el registro."],
    ]);
  });
});
