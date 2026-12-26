// Confirming who acts on a computer with the fingerprint on the phone (RF-US-29; ADR-0047 §8, ADR-0031 §4; ADR-0050
// §4): the computer's session asks for a code of its own purpose, a phone of the same account reads it, learns what it
// approves and puts a fresh fingerprint for that very code; only the session that asked is confirmed, for
// confirmationMinutes. What must not confirm: confirmCodeRefused.test.ts.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { hostNow } from "./signinFixtures";
import {
  answer,
  approve,
  askCode,
  askFingerprint,
  codeOf,
  confirmations,
  counter,
  read,
  refuse,
  wait,
} from "./confirmCodeFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
beforeEach(() => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
});
afterEach(() => vi.resetAllMocks());

const { computerCodeSeconds: lasts, confirmationMinutes, confirmCodesPerAccount } = defaultSigninLimits;
const after = (seconds: number): string => new Date(Date.parse(hostNow) + seconds * 1000).toISOString();

describe("confirming a computer with the phone", () => {
  it("RF-US-29, ADR-0050 §4: the phone reads what it approves, puts the fingerprint, and that computer is confirmed", async () => {
    const at = await counter();
    const another = await at.host.enter("u1", "computer");
    expect(at.code).toEqual({
      code: expect.stringMatching(/^[\w-]{22}$/),
      secret: expect.stringMatching(/^[\w-]{43}$/),
      seconds: lasts,
      hasFingerprint: true,
    });
    const first = wait(at, "new");
    expect(await (await read(at)).json()).toEqual({
      computer: { browser: null, system: null, askedAt: "15:00", isSameNetwork: true, purpose: "confirm" },
      isSignedIn: true,
    });
    expect(await first).toBe("read");
    const second = wait(at, "read");
    const { challenge } = (await (await askFingerprint(at)).json()) as { challenge: string };
    expect(await (await answer(at)).json()).toEqual({ isApproved: true });
    expect(webauthn.verifyAuthenticationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedChallenge: challenge, requireUserVerification: true }),
    );
    expect(await second).toBe("approved");
    // Neither the phone nor the person's other computer.
    expect(await confirmations(at)).toEqual([
      {
        user_id: "u1",
        device: "computer",
        confirmed_until: after(confirmationMinutes * 60),
        confirmed_with: "phone",
      },
    ]);
    const me = async (cookie: string): Promise<unknown> => (await at.host.send("/me", cookie)).json();
    expect(await me(at.computer)).toMatchObject({ isConfirmed: true, confirmation: { method: "phone" } });
    expect(await me(another.cookie)).toMatchObject({ isConfirmed: false });
  });

  it("RF-US-29: the confirmation lasts confirmationMinutes, not more", async () => {
    const at = await counter();
    await approve(at);
    at.host.setNow(after(confirmationMinutes * 60));
    expect(await (await at.host.send("/me", at.computer)).json()).toMatchObject({ isConfirmed: false });
  });

  it("RF-US-29, RF-US-09: a phone locked since yesterday confirms with the fingerprint, which unlocks it", async () => {
    const at = await counter();
    at.host.setNow("2026-12-17T11:00:00.000Z");
    const later = { ...at, code: await askCode(at.host, at.computer, at.ip) };
    expect((await at.host.send("/me", at.phone)).status).toBe(401);
    expect((await approve(later)).status).toBe(200);
    expect((await at.host.send("/me", at.phone)).status).toBe(200);
  });

  it("RF-US-29, RF-US-02: a phone nobody is signed in to confirms with the fingerprint, and stays signed out", async () => {
    const at = await counter();
    expect((await approve(at, { cookie: "" })).status).toBe(200);
    expect(await confirmations(at)).toMatchObject([{ device: "computer", confirmed_with: "phone" }]);
    expect(at.host.actedBy.at(-1)).toMatchObject({ userId: "u1", device: "phone", ref: null });
  });

  it("RF-US-29, RF-US-33: with no fingerprint registered the computer learns it, and the phone cannot approve", async () => {
    const at = await counter({ hasFingerprint: false });
    expect(at.code.hasFingerprint).toBe(false);
    await read(at);
    expect(await codeOf(await askFingerprint(at))).toEqual([409, "no_fingerprint"]);
    expect(await confirmations(at)).toEqual([]);
  });

  it("RF-US-29, RF-AU-10: «No, cancelar» on the phone ends the code, and the computer hears it", async () => {
    const at = await counter();
    await read(at);
    const waiting = wait(at, "read");
    expect(await (await refuse(at)).json()).toEqual({ isRefused: true });
    expect(await waiting).toBe("refused");
    expect(at.host.actedBy.some((session) => session?.device === "phone")).toBe(true);
    expect(await codeOf(await approve(at))).toEqual([410, "code_expired"]);
    expect(await wait(at, "read")).toBe("refused");
    expect(await confirmations(at)).toEqual([]);
  });
});

describe("the live codes to confirm", () => {
  it("RF-US-29, RF-CF-17: an account holds confirmCodesPerAccount at most: one more ends its oldest", async () => {
    const at = await counter();
    const waiting = wait(at, "new");
    const second = { ...at, code: await askCode(at.host, at.computer, at.ip) };
    for (let live = 2; live <= confirmCodesPerAccount; live += 1) await askCode(at.host, at.computer, at.ip);
    expect(await waiting).toBe("expired");
    expect(await codeOf(await read(at))).toEqual([410, "code_expired"]);
    expect((await read(second)).status).toBe(200);
  });

  it("RF-US-29, ADR-0043 §5: the codes a network asks for without session never leave the account without its own", async () => {
    const at = await counter();
    const { computerCodesPerNetwork: most } = defaultSigninLimits;
    const enter = (): Promise<Response> => at.host.post("/qr/new", { cookie: "", ip: at.ip });
    for (let live = 0; live < most; live += 1) expect((await enter()).status).toBe(200);
    expect((await enter()).status).toBe(429);
    expect((await at.host.post("/confirm/code", { cookie: at.computer, ip: at.ip })).status).toBe(200);
  });
});
