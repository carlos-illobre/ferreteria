// Who approves the computer's code (RF-US-01, RF-US-02; ADR-0031 §4): whoever puts a valid fingerprint of an account
// authorized at that moment, whatever the phone's session, or without any; and what it leaves on that phone. Whoever only
// sees the code cannot use it nor keep it from its owner.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answer, approve, askFingerprint, codeOf, enter, post, read, world } from "./computerCodeFixtures";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { addPasskey, assertion } from "./passkeyFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
beforeEach(() => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
});
afterEach(() => vi.resetAllMocks());

describe("whoever puts the fingerprint, whatever the phone's session (RF-US-02)", () => {
  // A phone nobody signed in to: only its fingerprint says who it is.
  const nobody = { Cookie: "" };

  it("RF-US-02: without any session, the passkey says who it is, and the computer goes in as them", async () => {
    const w = await world();
    expect(await (await read(w, post({ code: w.code.code }, w.ip, nobody))).json()).toMatchObject({
      computer: { purpose: "enter" },
      isSignedIn: false,
    });
    const options = (await (await askFingerprint(w, nobody)).json()) as object;
    // Any passkey of this site: the phone says whose.
    expect(options).toMatchObject({ userVerification: "required" });
    expect(options).not.toHaveProperty("allowCredentials.0");
    const approved = await answer(w, nobody);
    expect(await approved.json()).toEqual({ isApproved: true, phone: "entered" });
    expect((await enter(w)).status).toBe(200);
    // The phone too, with a session of its own that only this browser got: the usual one, not confirmed.
    const [cookie = ""] = approved.headers.getSetCookie();
    expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Lax/);
    expect(cookie).toContain(`Max-Age=${defaultSigninLimits.phoneSessionDays * 86_400};`);
    expect(cookie).not.toContain(w.phoneCookie);
    const mine = cookie.replace(/;.*/, "");
    expect(await (await w.host.send("/me", mine)).json()).toMatchObject({ userId: "u1", device: "phone" });
    const sessions = await w.host.db.selectFrom("session").selectAll().orderBy("created_at").execute();
    expect(sessions.map(({ device }) => device).sort()).toEqual(["computer", "phone", "phone"]);
    expect(sessions.every((session) => session.confirmed_until === null)).toBe(true);
    // The next day it asks for the fingerprint, as any phone.
    w.host.setNow("2026-12-17T15:00:00.000Z");
    expect((await w.host.send("/me", mine)).status).toBe(401);
  });

  it.each([
    ["expired", { expires_at: "2026-12-16T14:00:00.000Z" }, "entered"],
    ["locked", { unlocked_until: "2026-12-16T14:00:00.000Z" }, "in"],
  ])("RF-US-02, RF-US-09: with its session %s, the same, and the phone is in", async (_, change, after) => {
    const w = await world();
    await w.host.db.updateTable("session").set(change).execute();
    await read(w);
    const approved = await approve(w);
    expect(await approved.json()).toMatchObject({ phone: after });
    const cookie = approved.headers.getSetCookie()[0]?.replace(/;.*/, "") ?? w.phoneCookie;
    expect((await w.host.send("/me", cookie)).status).toBe(200);
    expect((await enter(w)).status).toBe(200);
    expect(await w.host.db.selectFrom("session").select("ref").execute()).toHaveLength(2);
  });

  it("RF-US-02: what is no good for the computer signs nobody in on the phone: a code that ran out, a fingerprint refused", async () => {
    const w = await world();
    await askFingerprint(w, nobody);
    vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValueOnce({
      verified: false,
    } as webauthn.VerifiedAuthenticationResponse);
    const refused = await answer(w, nobody);
    await askFingerprint(w, nobody);
    w.host.setNow("2026-12-16T15:03:00.000Z");
    const late = await answer(w, nobody);
    expect([refused.status, late.status]).toEqual([403, 410]);
    expect([...refused.headers.getSetCookie(), ...late.headers.getSetCookie()]).toEqual([]);
    expect(await w.host.db.selectFrom("session").select("ref").execute()).toHaveLength(1);
  });

  it("RF-US-02: a browser with a computer's session keeps it: it is not swapped for a phone's", async () => {
    const w = await world();
    const { cookie } = await w.host.enter("u1", "computer");
    await askFingerprint(w, { Cookie: cookie });
    const approved = await answer(w, { Cookie: cookie });
    expect(await approved.json()).toMatchObject({ phone: "in" });
    expect(approved.headers.getSetCookie()).toEqual([]);
  });

  it("RF-US-02: on a phone where someone else is in, the computer goes in as whoever puts the fingerprint, and that session stays as it was", async () => {
    const w = await world();
    w.host.accounts.set("u2", { email: "usuario2@ejemplo.com", isRemoved: false });
    await addPasskey(w.host.db, "u2", "other-credential");
    await askFingerprint(w);
    const approved = await answer(w, {}, "other-credential");
    expect(await approved.json()).toEqual({ isApproved: true, phone: "other" });
    expect(approved.headers.getSetCookie()).toEqual([]);
    expect(w.host.actedBy.at(-1)).toMatchObject({ userId: "u2", ref: null });
    const cookie = String((await enter(w)).headers.getSetCookie()[0]).replace(/;.*/, "");
    expect(await (await w.host.send("/me", cookie)).json()).toMatchObject({ userId: "u2" });
    expect(await (await w.host.send("/me", w.phoneCookie)).json()).toMatchObject({ userId: "u1" });
  });

  it("RF-US-01: a valid fingerprint of an account no longer authorized lets nobody in, and names nobody", async () => {
    const w = await world();
    await askFingerprint(w, nobody);
    w.host.accounts.set("u1", { email: "usuario1@ejemplo.com", isRemoved: true });
    expect(await codeOf(await answer(w, nobody))).toEqual([403, "account_not_authorized"]);
    expect(w.host.actedBy.at(-1)).toBeNull();
    expect(await codeOf(await enter(w))).toEqual([410, "code_expired"]);
  });

  it("RF-US-02: a passkey nobody has here (any more) is refused, as is an answer that is no answer", async () => {
    const w = await world();
    await askFingerprint(w, nobody);
    expect(await codeOf(await answer(w, nobody, "unknown-credential"))).toEqual([
      403,
      "fingerprint_rejected",
    ]);
    const broken = {
      ...assertion(),
      response: { clientDataJSON: "%%%", authenticatorData: "", signature: "" },
    };
    const init = post({ code: w.code.code, assertion: broken }, w.ip, nobody);
    expect(await codeOf(await w.ask("approve", init))).toEqual([403, "fingerprint_rejected"]);
  });

  it("RF-US-02, ADR-0031 §4: whoever only sees the code cannot keep it from its owner: reading it gives time once, and challenges do not spoil each other", async () => {
    const w = await world();
    await read(w);
    await askFingerprint(w);
    const mine = w.challenge as string;
    const { challengesPerCode, computerCodeSeconds } = defaultSigninLimits;
    for (let other = 1; other < challengesPerCode; other += 1) await askFingerprint({ ...w }, nobody);
    w.host.setNow("2026-12-16T15:00:50.000Z");
    expect((await read(w, post({ code: w.code.code }, w.ip, nobody))).status).toBe(200);
    expect((await answer({ ...w, challenge: mine })).status).toBe(200);
    expect(computerCodeSeconds).toBe(60);
    // One more than the cap drops the oldest: that phone asks again.
    const full = await world();
    await askFingerprint(full);
    const oldest = full.challenge as string;
    for (let other = 0; other < challengesPerCode; other += 1) await askFingerprint(full, nobody);
    expect(await codeOf(await answer({ ...full, challenge: oldest }))).toEqual([403, "fingerprint_rejected"]);
    full.host.setNow("2026-12-16T15:01:00.000Z");
    expect(await codeOf(await read(full))).toEqual([410, "code_expired"]);
  });
});
