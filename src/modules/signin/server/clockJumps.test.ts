// S11: a server clock that jumps ahead and comes back never makes what a sign-in gives last longer (RF-US-29, RF-US-33,
// RF-US-02; ADR-0031 §3, §4): what was given while it was ahead, or was alive then, ends when it is back.
import * as webauthn from "@simplewebauthn/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { codeOf, enter, post, read, world, type World } from "./computerCodeFixtures";
import { addPasskey, assertion } from "./passkeyFixtures";
import { hostNow, testHost, type TestHost } from "./signinFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
beforeEach(() => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
});

const ahead = "2026-12-16T18:00:00.000Z";
const confirm = async (host: TestHost, cookie: string, whileWaiting = (): void => undefined) => {
  await host.post("/confirm/options", { cookie });
  whileWaiting();
  return host.post("/confirm/fingerprint", { cookie, body: assertion() });
};
const phoneOf = async (host: TestHost): Promise<string> => {
  await addPasskey(host.db, "u1");
  return (await host.enter("u1", "phone")).cookie;
};
const me = async (host: TestHost, cookie: string): Promise<unknown> =>
  (await host.send("/me", cookie)).json();

describe("a clock that was ahead and is back", () => {
  it("RF-US-29: a confirmation given then confirms nothing more, asked with or without the phone's lock", async () => {
    const host = await testHost();
    const cookie = await phoneOf(host);
    host.setNow(ahead);
    expect((await confirm(host, cookie)).status).toBe(200);
    expect(await me(host, cookie)).toMatchObject({ isConfirmed: true });
    host.setNow(hostNow);
    expect(await me(host, cookie)).toMatchObject({ isConfirmed: false });
    await host.post("/fingerprint/options", { cookie });
    expect(host.actedBy.at(-1)).toMatchObject({ isConfirmed: false });
  });

  it.each([
    ["a request", (host: TestHost, cookie: string) => host.send("/me", cookie)],
    [
      "the phone asking to unlock",
      (host: TestHost, cookie: string) => host.post("/fingerprint/options", { cookie }),
    ],
  ])(
    "CLK-4, RF-US-29: seen once by %s, it is no confirmation either when its date really comes",
    async (_, seenBy) => {
      const host = await testHost();
      const cookie = await phoneOf(host);
      host.setNow(ahead);
      await confirm(host, cookie);
      host.setNow(hostNow);
      await seenBy(host, cookie);
      host.setNow("2026-12-16T18:01:00.000Z");
      expect(await me(host, cookie)).toMatchObject({ isConfirmed: false });
      expect((await confirm(host, cookie)).status).toBe(200);
      expect(await me(host, cookie)).toMatchObject({ isConfirmed: true });
    },
  );

  it("RF-US-33: a sign-in of then is no fresh proof to register a fingerprint", async () => {
    const host = await testHost();
    // By a little: further ahead, the session itself is over (sessionsAhead.test.ts).
    host.setNow("2026-12-16T15:04:00.000Z");
    const { cookie } = await host.enter("u1", "phone");
    host.setNow(hostNow);
    expect(await codeOf(await host.post("/fingerprint/new", { cookie }))).toEqual([
      403,
      "fresh_sign_in_needed",
    ]);
  });

  it("ADR-0031 §3: a challenge of then is not answered any more", async () => {
    const host = await testHost();
    const cookie = await phoneOf(host);
    host.setNow(ahead);
    const response = await confirm(host, cookie, () => host.setNow(hostNow));
    expect(await codeOf(response)).toEqual([403, "fingerprint_rejected"]);
  });

  it("RF-US-02, ADR-0043 §5: a computer's code of then is gone, and takes no place of a new one", async () => {
    const w: World = await world();
    w.host.setNow(ahead);
    const asked = async (): Promise<Response> => w.ask("new", post({}, w.ip, { Cookie: "" }));
    for (let n = 0; n < 9; n += 1) expect((await asked()).status).toBe(200);
    w.code = (await (await asked()).json()) as World["code"];
    w.host.setNow(hostNow);
    expect((await read(w)).status).toBe(410);
    expect((await enter(w)).status).toBe(410);
    expect((await asked()).status).toBe(200);
  });

  it("RF-US-01, RF-US-31: the sessions of an account taken away then stay ended, also once it is authorized again", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "computer");
    host.setNow(ahead);
    await host.db.transaction().execute((trx) => host.signin.endUserSessions(trx, "u1"));
    host.setNow(hostNow);
    expect((await host.send("/me", cookie)).status).toBe(401);
  });
});
