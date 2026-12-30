// Ingreso with a session (CU-01, CU-02; ADR-0031 §2, §5): who is signed in, «Salir», and a removed user's
// sessions.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp } from "@backend/app/testApp";
import type { Account, InstallationAnswer } from "@shared/login/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

describe("the signed-in account", () => {
  it.each([
    ["ana.perez@example.com", "Ana Perez", "AP"],
    ["juan_carlos-gomez@example.com", "Juan Carlos Gomez", "JC"],
    ["usuario1@example.com", "Usuario1", "US"],
  ])("CU-02: %s is shown as «%s» (%s)", async (email, name, initials) => {
    const app = await testApp();
    await app.db.updateTable("authorized_user").set({ email }).execute();
    // The session by its name, never its token (S11 NEW-4).
    const { ref } = await app.db.selectFrom("session").select("ref").executeTakeFirstOrThrow();
    expect(await (await app.request("/api/login/account")).json()).toEqual({
      account: { name, email, initials },
      fingerprint: null,
      // Everything but what only the SuperAdministrador gives (RF-RS-45): the tests' user has the invented common roles.
      permissions: permissionCatalog.permissions
        .map(({ id }) => id)
        .filter((id) => !permissionCatalog.reserved.has(id)),
      sessionRef: ref,
      offline: { isOn: true, hours: 12 },
      asksBeforeCharge: true,
    });
  });

  it("CU-02: the fingerprint shown is the last one registered", async () => {
    const app = await testApp();
    const passkey = { user_id: app.userId, public_key: "a2V5", counter: 0, transports: "[]" };
    await app.db
      .insertInto("passkey")
      .values([
        { ...passkey, id: "old", created_at: "2026-11-30T13:00:00.000Z" },
        // 00:30 of 3 Dec in Argentina.
        { ...passkey, id: "new", created_at: "2026-12-03T03:30:00.000Z" },
      ])
      .execute();
    const account = (await (await app.request("/api/login/account")).json()) as Account;
    expect(account.fingerprint).toEqual({ registeredOn: "03/12" });
  });
});

describe("the installation's environment", () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ["produccion", "usual"],
    ["pruebas", "usual"],
    ["preproduccion", "preproduction"],
    ["", "unknown"],
    ["preproduccion ", "unknown"],
    ['"preproduccion"', "unknown"],
    ["Preproduccion", "unknown"],
    ["preproducción", "unknown"],
    ["produccion ", "unknown"],
  ])(
    "RF-CF-21 (S7 SRV-1, UI-5): with BACKUP_ENVIRONMENT=%j the server says %j",
    async (environment, said) => {
      vi.stubEnv("BACKUP_ENVIRONMENT", environment);
      const app = await testApp();
      const answer = (await (await app.request("/api/login/installation")).json()) as InstallationAnswer;
      expect(answer).toEqual({ installation: said });
    },
  );
});

describe("«Salir»", () => {
  it("ADR-0031 §2: ends the session on the server; the cookie left opens nothing", async () => {
    const app = await testApp();
    const response = await app.request("/api/login/signOut", {
      method: "POST",
      body: "{}",
      headers: { "Content-Type": "application/json" },
    });
    expect(await response.json()).toEqual({ isSignedOut: true });
    // S11 NEW-8: a late answer never takes the cookie of whoever came in meanwhile.
    expect(response.headers.getSetCookie()).toEqual([]);
    expect((await app.request("/api/login/account")).status).toBe(401);
  });
});

describe("a removed user", () => {
  it("ADR-0031 §5: a session left behind opens nothing once the email is removed", async () => {
    const app = await testApp();
    await app.db.updateTable("authorized_user").set({ removed_at: "2026-12-16T14:00:00.000Z" }).execute();
    expect((await app.request("/api/login/account")).status).toBe(401);
  });
});
