// Who approves the computer's code, and how (CU-01 «entrar en la laptop»; RF-US-02, RF-US-09; ADR-0031 §4 and §8):
// only the phone session that read it, with a fresh fingerprint answering the challenge kept with that code; a
// missing, reused or refused answer does not let the computer in. Failures count toward the limit per address.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComputerCode } from "@shared/login/types";
import { asPhone } from "./testPhone";
import {
  answer,
  approve,
  askFingerprint,
  codeOf,
  computer,
  enter,
  phone,
  post,
  read,
  wait,
  world,
} from "./testCode";

vi.mock("@simplewebauthn/server", { spy: true });
const verified = (isVerified: boolean): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: isVerified,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
};
beforeEach(() => verified(true));
afterEach(() => vi.resetAllMocks());

describe("the fingerprint that approves", () => {
  it("CU-01, RF-US-02: the phone signs the challenge kept with the code it read; then the computer goes in", async () => {
    const w = await world();
    await read(w);
    const options = (await (await askFingerprint(w)).json()) as { challenge: string };
    expect(options).toMatchObject({
      userVerification: "required",
      allowCredentials: [{ id: "made-up-credential", type: "public-key", transports: ["internal"] }],
    });
    expect(await (await answer(w)).json()).toEqual({ isApproved: true });
    expect(webauthn.verifyAuthenticationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedChallenge: options.challenge, requireUserVerification: true }),
    );
    const passkey = await w.app.db.selectFrom("passkey").select("counter").executeTakeFirstOrThrow();
    expect(passkey.counter).toBe(5);
    expect((await enter(w)).status).toBe(200);
  });

  it("CU-01, RF-US-02: without a fingerprint asked for this code, the answer is refused", async () => {
    const w = await world();
    await read(w);
    expect(await codeOf(await answer(w))).toEqual([403, "fingerprint_rejected"]);
    expect(webauthn.verifyAuthenticationResponse).not.toHaveBeenCalled();
    expect(await wait(w, "new")).toBe("read");
  });

  it("CU-01, RF-US-02: a fingerprint the server does not accept is refused, and its challenge is not used again", async () => {
    const w = await world();
    await read(w);
    await askFingerprint(w);
    verified(false);
    expect(await codeOf(await answer(w))).toEqual([403, "fingerprint_rejected"]);
    verified(true);
    expect(await codeOf(await answer(w))).toEqual([403, "fingerprint_rejected"]);
    expect((await approve(w)).status).toBe(200);
  });

  it("CU-01, RF-US-02: a challenge asked again replaces the one before", async () => {
    const w = await world();
    await read(w);
    const first = (await (await askFingerprint(w)).json()) as { challenge: string };
    const second = (await (await askFingerprint(w)).json()) as { challenge: string };
    await answer(w);
    expect(webauthn.verifyAuthenticationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedChallenge: second.challenge }),
    );
    expect(second.challenge).not.toBe(first.challenge);
  });

  it("CU-01, RF-US-02: a phone without a registered fingerprint cannot approve", async () => {
    const w = await world();
    await w.app.db.deleteFrom("passkey").execute();
    await read(w);
    expect(await codeOf(await askFingerprint(w))).toEqual([409, "no_fingerprint"]);
  });

  it("RF-US-09: a locked phone approves with the fresh fingerprint, which also unlocks it for the day", async () => {
    const w = await world();
    w.app.setNow("2026-12-17T11:00:00.000Z");
    const later = (await (await w.ask("new", computer({}, w.ip))).json()) as ComputerCode;
    const locked = { ...w, code: later };
    expect((await w.app.request("/api/login/account", asPhone())).status).toBe(401);
    expect((await read(locked)).status).toBe(200);
    expect((await approve(locked)).status).toBe(200);
    expect((await w.app.request("/api/login/account", asPhone())).status).toBe(200);
  });
});

describe("who approves", () => {
  it("RF-US-02: a phone without session cannot read the code", async () => {
    const w = await world();
    const init = post({ code: w.code.code }, w.ip, { Cookie: "" });
    expect(await codeOf(await read(w, init))).toEqual([401, "session_expired"]);
  });

  it("RF-US-02: only the phone that read the code approves it; the computer cannot", async () => {
    const w = await world();
    await read(w);
    const asComputer = { Cookie: "__Host-session=made-up-session-token" };
    expect(await codeOf(await approve(w, asComputer))).toEqual([401, "session_expired"]);
    await w.app.db.updateTable("session").set({ device: "phone" }).where("device", "=", "computer").execute();
    expect(await codeOf(await askFingerprint(w, asComputer))).toEqual([410, "code_expired"]);
    expect(await codeOf(await answer(w, asComputer))).toEqual([410, "code_expired"]);
    expect(await codeOf(await read(w, asPhone(post({ code: w.code.code }, w.ip, asComputer))))).toEqual([
      410,
      "code_expired",
    ]);
  });
});

describe("limits", () => {
  it("ADR-0031 §8: after 10 failed attempts the address gets 429 until the window ends", async () => {
    const w = await world();
    w.app.setNow("2026-12-16T15:01:00.000Z");
    for (let index = 0; index < 10; index += 1) await read(w);
    expect(await codeOf(await w.ask("new", computer({}, w.ip)))).toEqual([429, "too_many_attempts"]);
    expect(await codeOf(await enter(w))).toEqual([429, "too_many_attempts"]);
  });

  it.each([
    ["read", { code: "too-short" }],
    ["options", { code: 7 }],
    ["approve", { code: "AbCdEfGhIjKlMnOpQrSt-_", assertion: {} }],
    ["wait", { secret: "x".repeat(43), after: "approved" }],
    ["enter", {}],
  ])("ADR-0028 §3: %s with a body that does not match answers 400", async (path, body) => {
    const w = await world();
    const response = await w.ask(path, phone(body, w.ip));
    expect(await codeOf(response)).toEqual([400, "invalid_body"]);
  });

  it("ADR-0043 §5: past 1000 live codes nobody gets another until some expire", async () => {
    const w = await world();
    let status = 200;
    for (let index = 0; index < 1001 && status === 200; index += 1)
      status = (await w.ask("new", computer({}, w.ip))).status;
    expect(status).toBe(429);
    w.app.setNow("2026-12-16T15:05:00.000Z");
    expect((await w.ask("new", computer({}, w.ip))).status).toBe(200);
    // The rest of the file finds the memory empty again.
    w.app.setNow("2026-12-16T15:10:00.000Z");
    await w.ask("new", computer({}, w.ip));
  });
});
