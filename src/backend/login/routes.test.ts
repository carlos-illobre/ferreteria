// Ingreso with a session (CU-01, CU-02; ADR-0031 §2, §5): who is signed in, «Salir», and a removed user's
// sessions.
import { describe, expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import type { Account } from "@shared/login/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

describe("the signed-in account", () => {
  it.each([
    ["ana.perez@example.com", "Ana Perez", "AP"],
    ["juan_carlos-gomez@example.com", "Juan Carlos Gomez", "JC"],
    ["usuario1@example.com", "Usuario1", "US"],
  ])("CU-02: %s is shown as «%s» (%s)", async (email, name, initials) => {
    const app = await testApp();
    await app.db.updateTable("authorized_user").set({ email }).execute();
    expect(await (await app.request("/api/login/account")).json()).toEqual({
      account: { name, email, initials },
      fingerprint: null,
      permissions: permissionCatalog.permissions.map(({ id }) => id),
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

describe("«Salir»", () => {
  it("ADR-0031 §2: ends the session on the server and clears the cookie", async () => {
    const app = await testApp();
    const response = await app.request("/api/login/signOut", { method: "POST", body: "{}" });
    expect(await response.json()).toEqual({ isSignedOut: true });
    expect(response.headers.getSetCookie()[0]).toMatch(
      /^__Host-session=; Max-Age=0; Path=\/; HttpOnly; Secure; SameSite=Lax/,
    );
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
