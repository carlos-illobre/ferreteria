// What must not confirm a computer (RF-US-29; ADR-0047 §8, audit S1): someone with a stolen session or the computer
// left open, a phone with another account, a code expired, used or of a session that is over, a
// fingerprint missing, refused or for another code. Nothing here leaves any session confirmed.
// A code of the other purpose: codePurposes.test.ts.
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
  otherPhone,
  read,
  refuse,
  wait,
} from "./confirmCodeFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
const verified = (isVerified: boolean): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: isVerified,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
};
beforeEach(() => verified(true));
afterEach(() => vi.resetAllMocks());

const { computerCodeSeconds: lasts, signInFailures } = defaultSigninLimits;
const after = (seconds: number): string => new Date(Date.parse(hostNow) + seconds * 1000).toISOString();
const gone = [410, "code_expired"];

describe("who confirms", () => {
  it("RF-US-29: a phone with another account is told so; the code ends and the computer hears why", async () => {
    const at = await counter();
    const other = await otherPhone(at);
    const waiting = wait(at, "new");
    expect(await codeOf(await read(at, other))).toEqual([403, "code_of_other_account"]);
    expect(await waiting).toBe("otherAccount");
    expect(await codeOf(await approve(at, other))).toEqual(gone);
    expect(await codeOf(await approve(at))).toEqual(gone);
    expect(await confirmations(at)).toEqual([]);
  });

  it("RF-US-29: once the owner's phone read it, no other phone reads, approves nor refuses it", async () => {
    const at = await counter();
    const other = await otherPhone(at);
    await read(at);
    await askFingerprint(at);
    expect(await codeOf(await read(at, other))).toEqual(gone);
    expect(await codeOf(await answer(at, other))).toEqual(gone);
    expect(await codeOf(await refuse(at, other))).toEqual(gone);
    expect((await answer(at)).status).toBe(200);
  });

  it("RF-US-29: a stolen session of the computer cannot approve its own code", async () => {
    const at = await counter();
    expect(await codeOf(await read(at, at.computer))).toEqual([401, "session_expired"]);
    await read(at);
    expect(await codeOf(await answer(at, at.computer))).toEqual([401, "session_expired"]);
    expect(await confirmations(at)).toEqual([]);
  });

  it("RF-US-29: without a session nobody asks for a code to confirm", async () => {
    const at = await counter();
    const response = await at.host.post("/confirm/code", { cookie: "", ip: at.ip });
    expect(await codeOf(response)).toEqual([401, "session_expired"]);
  });

  it("RF-US-29: a stolen session of the phone, without its owner's finger, confirms nothing", async () => {
    const at = await counter();
    await read(at);
    expect(await codeOf(await answer(at))).toEqual([403, "fingerprint_rejected"]);
    expect(webauthn.verifyAuthenticationResponse).not.toHaveBeenCalled();
    verified(false);
    await askFingerprint(at);
    expect(await codeOf(await answer(at))).toEqual([403, "fingerprint_rejected"]);
    // The challenge was spent.
    verified(true);
    expect(await codeOf(await answer(at))).toEqual([403, "fingerprint_rejected"]);
    expect(await confirmations(at)).toEqual([]);
  });

  it("RF-US-29: the fingerprint put for one computer's code does not serve another's", async () => {
    const at = await counter();
    const thief = await at.host.enter("u1", "computer");
    const stolen = { ...at, code: await askCode(at.host, thief.cookie, at.ip) };
    await read(at);
    await read(stolen);
    await askFingerprint(at);
    expect(await codeOf(await answer(stolen))).toEqual([403, "fingerprint_rejected"]);
    expect(await confirmations(at)).toEqual([]);
  });
});

describe("a code that no longer confirms", () => {
  it("RF-US-29, RF-CF-17: unread for computerCodeSeconds, or read and not approved in as many more", async () => {
    const at = await counter();
    at.host.setNow(after(lasts));
    expect(await codeOf(await read(at))).toEqual(gone);
    const second = { ...at, code: await askCode(at.host, at.computer, at.ip) };
    await read(second);
    await askFingerprint(second);
    at.host.setNow(after(2 * lasts));
    expect(await codeOf(await answer(second))).toEqual(gone);
    expect(await wait(second, "read")).toBe("expired");
    expect(await confirmations(at)).toEqual([]);
  });

  it("RF-US-29: it confirms once", async () => {
    const at = await counter();
    await approve(at);
    await at.host.db.updateTable("session").set({ confirmed_until: null }).execute();
    expect(await codeOf(await approve(at))).toEqual(gone);
    expect(await codeOf(await refuse(at))).toEqual(gone);
    expect(await confirmations(at)).toEqual([]);
  });

  it("RF-US-29: if the computer signed out meanwhile, nothing is confirmed, nor the session that came after", async () => {
    const at = await counter();
    await read(at);
    await askFingerprint(at);
    await at.host.post("/out", { cookie: at.computer });
    await at.host.enter("u1", "computer");
    expect(await codeOf(await answer(at))).toEqual(gone);
    expect(await confirmations(at)).toEqual([]);
  });

  it("ADR-0031 §8: after signInFailures refusals from one address, it waits, also to ask for a code", async () => {
    const at = await counter();
    for (let failed = 0; failed < signInFailures; failed += 1) await answer(at);
    expect(await codeOf(await approve(at))).toEqual([429, "too_many_attempts"]);
    const asked = await at.host.post("/confirm/code", { cookie: at.computer, ip: at.ip });
    expect(await codeOf(asked)).toEqual([429, "too_many_attempts"]);
  });
});
