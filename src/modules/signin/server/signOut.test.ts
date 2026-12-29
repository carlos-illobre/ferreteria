// «Salir» (CU-01, ADR-0031 §2): the session ends on the server too and the host hears which
// session ended (it closes that device's channels).
import { expect, it } from "vitest";
import { hashToken } from "./hashToken";
import { testHost } from "./signinFixtures";

it("CU-01: signing out deletes this session, and only it, and tells the host", async () => {
  const host = await testHost();
  const phone = await host.enter("u1", "phone");
  const { cookie } = await host.enter("u1", "computer");
  const response = await host.send("/out", cookie, "POST");
  expect(await response.json()).toEqual({ isSignedOut: true });
  // S11 NEW-8: a late answer never takes the cookie of whoever came in meanwhile.
  expect(response.headers.getSetCookie()).toEqual([]);
  const tokenHash = hashToken(cookie.slice(cookie.indexOf("=") + 1));
  expect(host.ended).toEqual([{ userId: "u1", tokenHash }]);
  expect(await host.db.selectFrom("session").select("device").execute()).toEqual([{ device: "phone" }]);
  expect((await host.send("/me", cookie)).status).toBe(401);
  expect((await host.send("/me", phone.cookie)).status).toBe(200);
});

it("S11 NEW-8: a sign-out that names a session closes that one and no other", async () => {
  const host = await testHost();
  const { cookie } = await host.enter("u1", "computer");
  const { ref } = await host.db.selectFrom("session").select("ref").executeTakeFirstOrThrow();
  const other = await host.send("/out?ref=another", cookie, "POST");
  expect([other.status, await other.json()]).toMatchObject([409, { code: "other_session" }]);
  expect((await host.send("/me", cookie)).status).toBe(200);
  expect((await host.send(`/out?ref=${ref}`, cookie, "POST")).status).toBe(200);
  expect((await host.send("/me", cookie)).status).toBe(401);
});
