// «Salir» (CU-01, ADR-0031 §2): the session ends on the server too, the cookie is cleared and the host hears which
// session ended (it closes that device's channels).
import { expect, it } from "vitest";
import { hashToken } from "./hashToken";
import { testHost } from "./signinFixtures";

it("CU-01: signing out deletes this session, clears its cookie and tells the host", async () => {
  const host = await testHost();
  const phone = await host.enter("u1", "phone");
  const { cookie } = await host.enter("u1", "computer");
  const response = await host.send("/out", cookie, "POST");
  expect(await response.json()).toEqual({ isSignedOut: true });
  expect(response.headers.getSetCookie()[0]).toMatch(
    /^__Host-session=; Max-Age=0; Path=\/; HttpOnly; Secure; SameSite=Lax/,
  );
  const tokenHash = hashToken(cookie.slice(cookie.indexOf("=") + 1));
  expect(host.ended).toEqual([{ userId: "u1", tokenHash }]);
  expect(await host.db.selectFrom("session").select("device").execute()).toEqual([{ device: "phone" }]);
  expect((await host.send("/me", cookie)).status).toBe(401);
  expect((await host.send("/me", phone.cookie)).status).toBe(200);
});
