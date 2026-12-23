// Who a request without the session check names once it ends (ADR-0050 §4, RF-AU-09, RF-AU-10): the new session
// of a sign-in, the phone's that put the fingerprint (also when it was refused) and the one confirming with Google,
// left in c.var.session as sessionCheck leaves it, so an audit knows who acted; nobody when nobody was let in.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { approve, enter, read, world } from "./computerCodeFixtures";
import { confirmWithGoogle, signInWithGoogle } from "./googleFixtures";
import { addPasskey, assertion } from "./passkeyFixtures";
import { hostBrowser, hostNow, testHost, type TestHost } from "./signinFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const verified = (isVerified: boolean): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: isVerified,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
};

const last = ({ actedBy }: TestHost): unknown => actedBy.at(-1);

// The phone signed in yesterday, locked this morning.
const lockedPhone = async (): Promise<{ host: TestHost; cookie: string }> => {
  const host = await testHost();
  const { cookie } = await host.enter("u1", "phone");
  await addPasskey(host.db, "u1");
  host.setNow("2026-12-17T11:00:00.000Z");
  return { host, cookie };
};

const unlock = async ({ host, cookie }: { host: TestHost; cookie: string }): Promise<Response> => {
  await host.post("/fingerprint/options", { cookie });
  return host.post("/fingerprint/unlock", { cookie, body: assertion() });
};

describe("the session a request names once it ends", () => {
  it("ADR-0050 §4: a new session, as the session check would leave it", async () => {
    const host = await testHost();
    await host.enter("u1", "computer");
    expect(last(host)).toEqual({
      userId: "u1",
      email: "usuario1@ejemplo.com",
      device: "computer",
      isConfirmed: false,
      ref: "ref-1",
    });
  });

  it("RF-AU-09: signing in with Google names who came in; an account nobody let in names nobody", async () => {
    const host = await testHost();
    await signInWithGoogle(hostBrowser(host), { email: "usuario1@ejemplo.com" });
    expect(last(host)).toMatchObject({ userId: "u1", device: "phone" });
    await signInWithGoogle(hostBrowser(host), { email: "usuario9@ejemplo.com" });
    expect(last(host)).toBeNull();
  });

  it("RF-AU-09, RF-AU-10: the fingerprint of the day names the phone's owner, also when it is refused", async () => {
    const phone = await lockedPhone();
    verified(false);
    expect((await unlock(phone)).status).toBe(403);
    expect(last(phone.host)).toMatchObject({ userId: "u1", device: "phone", ref: "ref-1" });
    verified(true);
    expect((await unlock(phone)).status).toBe(200);
    expect(last(phone.host)).toMatchObject({ userId: "u1", device: "phone", isConfirmed: false });
  });

  it("RF-AU-09: without a phone session the fingerprint names nobody", async () => {
    const host = await testHost();
    expect((await host.post("/fingerprint/unlock", { cookie: "", body: assertion() })).status).toBe(401);
    expect(last(host)).toBeNull();
  });

  it("RF-AU-09: the computer's code names the phone that approves it and the computer that goes in", async () => {
    verified(true);
    const w = await world();
    await read(w);
    await approve(w);
    expect(last(w.host)).toMatchObject({ userId: "u1", device: "phone" });
    await enter(w);
    expect(last(w.host)).toMatchObject({ userId: "u1", device: "computer" });
  });

  it("RF-AU-10: the return of a confirmation names the session that confirms, also with another account", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "computer");
    const authTime = Date.parse(hostNow) / 1000;
    await confirmWithGoogle(hostBrowser(host, cookie), { email: "usuario2@ejemplo.com", authTime });
    expect(last(host)).toMatchObject({ userId: "u1", device: "computer" });
  });
});
