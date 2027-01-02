// The instance's settings come from its environment (ADR-0032), with the defaults of `pnpm dev:full`.
import { describe, expect, it } from "vitest";
import { readConfig } from "./readConfig";

describe("readConfig", () => {
  it("ADR-0021 §1: in development it listens only on this machine, with the database in .data/", () => {
    expect(readConfig({})).toEqual({
      host: "127.0.0.1",
      port: 3001,
      socket: undefined,
      hosts: [],
      isTrustedProxy: expect.any(Function),
      dbFile: ".data/ferrebress.db",
      staticDir: "dist/frontend",
      version: "dev",
    });
  });

  it("ADR-0043 §3: in the container it listens on the socket only the web server can open", () => {
    expect(readConfig({ LISTEN_SOCKET: "/run/web/http.sock" }).socket).toBe("/run/web/http.sock");
    expect(readConfig({ LISTEN_SOCKET: "" }).socket).toBeUndefined();
  });

  it("ADR-0068 §4 and §5: the addresses that open it and the proxies it believes, nobody by default", () => {
    const { hosts, isTrustedProxy } = readConfig({
      SITE_HOSTS: "Tienda.example, antes.example,",
      TRUSTED_PROXIES: "10.0.0.2",
    });
    expect([hosts, isTrustedProxy?.("10.0.0.2")]).toEqual([["tienda.example", "antes.example"], true]);
    expect(readConfig({}).isTrustedProxy?.("127.0.0.1")).toBe(false);
  });

  it("ADR-0041 §6: the container sets where it listens, its files and the deployed commit", () => {
    const env = {
      HOST: "0.0.0.0",
      PORT: "8080",
      DB_FILE: "/data/f.db",
      STATIC_DIR: "/app/web",
      VERSION: "abc123",
    };
    expect(readConfig(env)).toEqual({
      host: "0.0.0.0",
      port: 8080,
      socket: undefined,
      hosts: [],
      isTrustedProxy: expect.any(Function),
      dbFile: "/data/f.db",
      staticDir: "/app/web",
      version: "abc123",
    });
  });
});
