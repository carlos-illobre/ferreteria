// RF-CF-21 (S7 UI-1): the band the installation shows is the one its server last said; the device remembers it, so it
// opens without network as usual, and a device that never heard it knows nothing.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SignedInAccount } from "@shared/login/types";
import { environment } from "./environment";

const storage = (): Storage => {
  const stored = new Map<string, string>();
  return {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  } as Storage;
};

const account = (more: Partial<SignedInAccount>): SignedInAccount => ({
  account: { name: "Usuario de prueba", email: "usuario1@ejemplo.com", initials: "UP" },
  fingerprint: null,
  permissions: [],
  ...more,
});

beforeEach(() => {
  vi.stubGlobal("localStorage", storage());
  environment.recall();
});

describe("the environment's band", () => {
  it("S7 UI-1 RF-CF-21: a device that never heard the server knows nothing", () => {
    expect(environment.band.value).toBeNull();
  });

  it.each([
    [{ installation: "preproduction" }, "preproduction"],
    [{ installation: "usual" }, "usual"],
    [{ installation: "unknown" }, "unknown"],
    [{}, "unknown"],
  ] as const)("RF-CF-21 S7 SRV-1: the account %j says the band %s", (more, band) => {
    environment.heard(account(more));
    expect(environment.band.value).toBe(band);
  });

  it("S7 UI-1: opened again without network, the device recalls the last band it heard", () => {
    environment.heard(account({ installation: "preproduction" }));
    environment.recall();
    expect(environment.band.value).toBe("preproduction");
  });

  it("S7 UI-1: something else kept under its key is not a band", () => {
    localStorage.setItem("/|environment-band", "produccion");
    environment.recall();
    expect(environment.band.value).toBeNull();
  });
});
