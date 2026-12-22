// The computer's QR (RF-US-02; ADR-0031 §4, ADR-0030 §4): a one-time code of computerCodeSeconds (securityLimits) that the signed-in phone reads and
// approves; the computer, on its own channel without session, learns each step and trades the code and its secret
// for a computer session. A code that expired or was used does not serve.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sessionCookie } from "@modules/signin/server/cookies";
import type { ComputerCode } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import { approve, codeOf, computer, enter, phone, read, wait, world } from "./testCode";

vi.mock("@simplewebauthn/server", { spy: true });
// The phone's fingerprint is accepted (the checks it goes through are @simplewebauthn/server's).
beforeEach(() => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
});
afterEach(() => vi.resetAllMocks());

// The instant these seconds after the code was asked (testApp's clock starts at 15:00).
const after = (seconds: number): string =>
  new Date(Date.parse("2026-12-16T15:00:00.000Z") + seconds * 1000).toISOString();
const { computerCodeSeconds: lasts } = securityLimits;

describe("entering the computer with the phone", () => {
  it("RF-US-02: the phone reads, approves, and the computer goes in with a computer session", async () => {
    const w = await world();
    expect(w.code).toEqual({
      code: expect.stringMatching(/^[\w-]{22}$/),
      secret: expect.stringMatching(/^[\w-]{43}$/),
      seconds: lasts,
    });
    const first = wait(w, "new");
    expect(await (await read(w)).json()).toEqual({
      computer: { browser: null, system: null, askedAt: "12:00", isSameNetwork: true },
    });
    expect(await first).toBe("read");
    const second = wait(w, "read");
    expect(await (await approve(w)).json()).toEqual({ isApproved: true });
    expect(await second).toBe("approved");
    const response = await enter(w);
    expect(await response.json()).toEqual({ isIn: true });
    const token = /^__Host-session=([^;]+); Path=\/; HttpOnly; Secure; SameSite=Lax$/.exec(
      response.headers.getSetCookie()[0] ?? "",
    )?.[1];
    const session = await w.app.db
      .selectFrom("session")
      .selectAll()
      .where("device", "=", "computer")
      .execute();
    expect(session.map(({ user_id }) => user_id)).toEqual([w.app.userId, w.app.userId]);
    const asComputer = { headers: { Cookie: `${sessionCookie}=${String(token)}` } };
    expect((await w.app.request("/api/login/account", asComputer)).status).toBe(200);
  });

  it("ADR-0030 §4: a computer that asks late learns at once the step it missed", async () => {
    const w = await world();
    await read(w);
    expect(await wait(w, "new")).toBe("read");
    await approve(w);
    expect([await wait(w, "new"), await wait(w, "read")]).toEqual(["approved", "approved"]);
  });

  it("ADR-0030 §4: asking again ends the request it replaces", async () => {
    const w = await world();
    const replaced = wait(w, "new");
    const waiting = wait(w, "new");
    expect(await replaced).toBe("expired");
    await read(w);
    expect(await waiting).toBe("read");
  });

  it("ADR-0030 §4: the channel tells nothing about a code it does not have the secret of", async () => {
    const w = await world();
    const other = (await (await w.ask("new", computer({}, w.ip))).json()) as ComputerCode;
    await read(w);
    expect(await wait(w, "new", "made-up-secret-of-no-code-at-all-0123456789")).toBe("expired");
    // Nor about a step its own code never reached.
    expect(await wait(w, "read", other.secret)).toBe("expired");
  });
});

describe("which computer asked (QRLjacking)", () => {
  const windowsChrome =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

  it("RF-US-02: the phone learns the browser, the system and the time the computer asked, and that it is on its network", async () => {
    const w = await world();
    w.app.setNow("2026-12-16T15:42:10.000Z");
    const init = {
      ...computer({}, w.ip),
      headers: { Cookie: "", "X-Forwarded-For": w.ip, "User-Agent": windowsChrome },
    };
    const code = (await (await w.ask("new", init)).json()) as ComputerCode;
    expect(await (await read({ ...w, code })).json()).toEqual({
      computer: { browser: "Chrome", system: "Windows", askedAt: "12:42", isSameNetwork: true },
    });
  });

  it("RF-US-02: a computer on another network is told as such", async () => {
    const w = await world();
    const elsewhere = phone({ code: w.code.code }, "203.0.113.9");
    expect(await (await read(w, elsewhere)).json()).toMatchObject({ computer: { isSameNetwork: false } });
  });
});

describe("a code that no longer serves", () => {
  it("RF-US-02, RF-CF-17: a code not read within computerCodeSeconds expires", async () => {
    const w = await world();
    const waiting = wait(w, "new");
    w.app.setNow(after(lasts));
    expect(await codeOf(await read(w))).toEqual([410, "code_expired"]);
    expect(await wait(w, "new")).toBe("expired");
    await w.ask("new", computer({}, w.ip));
    expect(await waiting).toBe("expired");
  });

  it("RF-US-02, RF-CF-17: once read, the fingerprint has computerCodeSeconds more", async () => {
    const w = await world();
    w.app.setNow(after(lasts - 10));
    await read(w);
    w.app.setNow(after(2 * lasts - 11));
    expect((await approve(w)).status).toBe(200);
    w.app.setNow(after(2 * lasts - 10));
    expect(await codeOf(await enter(w))).toEqual([410, "code_expired"]);
  });

  it("RF-US-02: a used code does not serve again", async () => {
    const w = await world();
    await read(w);
    await approve(w);
    await enter(w);
    expect(await codeOf(await enter(w))).toEqual([410, "code_expired"]);
    expect(await codeOf(await read(w))).toEqual([410, "code_expired"]);
    expect(await codeOf(await approve(w))).toEqual([410, "code_expired"]);
  });

  it("RF-US-02: a code approved twice, or not approved yet, does not let the computer in", async () => {
    const w = await world();
    await read(w);
    expect(await codeOf(await enter(w))).toEqual([410, "code_expired"]);
    await approve(w);
    expect(await codeOf(await approve(w))).toEqual([410, "code_expired"]);
  });

  it("RF-US-02: another computer cannot use the code without its secret", async () => {
    const w = await world();
    const other = (await (await w.ask("new", computer({}, w.ip))).json()) as ComputerCode;
    await read(w);
    await approve(w);
    expect(await codeOf(await enter(w, other.secret))).toEqual([410, "code_expired"]);
    expect((await enter(w)).status).toBe(200);
  });
});
