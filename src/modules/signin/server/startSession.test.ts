// A new session (ADR-0031 §2, ADR-0043 §4; RF-US-05, RF-US-09, CU-01): its cookie, what the database keeps, the
// session this browser had replaced, and the host told who was seen (ADR-0053 §2). Its ref (ADR-0050 §4).
import { describe, expect, it } from "vitest";
import { hashToken } from "./hashToken";
import { testHost } from "./signinFixtures";

const tokenOf = (cookie: string): string => cookie.slice(cookie.indexOf("=") + 1);

describe("starting a session", () => {
  it("RF-US-09: on the phone, a 30-day cookie and the session unlocked until the host's end of the day", async () => {
    const host = await testHost();
    const { cookie, response } = await host.enter("u1", "phone");
    expect(response.headers.getSetCookie()[0]).toMatch(
      /^__Host-session=[\w-]{43}; Max-Age=2592000; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
    expect(await host.db.selectFrom("session").selectAll().execute()).toEqual([
      {
        token_hash: hashToken(tokenOf(cookie)),
        ref: "ref-1",
        user_id: "u1",
        device: "phone",
        expires_at: "2027-01-15T15:00:00.000Z",
        unlocked_until: "2026-12-16T23:59:59.999Z",
        created_at: "2026-12-16T15:00:00.000Z",
        confirmed_until: null,
        confirmed_with: null,
      },
    ]);
    expect(host.seen).toEqual(["u1"]);
  });

  it("RF-US-05: on the computer, a cookie that goes when the browser closes; the session lasts 7 days at most", async () => {
    const host = await testHost();
    const { response } = await host.enter("u1", "computer");
    expect(response.headers.getSetCookie()[0]).toMatch(
      /^__Host-session=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
    const until = "2026-12-23T15:00:00.000Z";
    expect(await host.db.selectFrom("session").select(["expires_at", "unlocked_until"]).execute()).toEqual([
      { expires_at: until, unlocked_until: until },
    ]);
  });

  it("CU-01: signing in again replaces the session this browser had, and no other", async () => {
    const host = await testHost();
    host.accounts.set("u2", { email: "usuario2@ejemplo.com", isRemoved: false });
    const other = await host.enter("u2", "phone");
    const first = await host.enter("u1", "computer");
    const second = await host.enter("u1", "computer", first.cookie);
    expect((await host.send("/me", first.cookie)).status).toBe(401);
    expect((await host.send("/me", second.cookie)).status).toBe(200);
    expect((await host.send("/me", other.cookie)).status).toBe(200);
    expect(await host.db.selectFrom("session").select("ref").orderBy("ref").execute()).toEqual([
      { ref: "ref-1" },
      { ref: "ref-3" },
    ]);
  });
});
