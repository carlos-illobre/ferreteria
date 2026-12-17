// The computer's QR (RF-US-02; ADR-0031 §4, ADR-0030 §4): a one-time code of 60 s that the signed-in phone reads and
// approves; the computer, on its own channel without session, learns each step and trades the code and its secret
// for a computer session. A code that expired or was used does not serve.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sessionCookie } from "@backend/app/sessionCookie";
import type { ComputerCode } from "@shared/login/types";
import { approve, codeOf, computer, enter, read, wait, world } from "./testCode";

vi.mock("@simplewebauthn/server", { spy: true });
// The phone's fingerprint is accepted (the checks it goes through are @simplewebauthn/server's).
beforeEach(() => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
});
afterEach(() => vi.resetAllMocks());

describe("entering the computer with the phone", () => {
  it("RF-US-02: the phone reads, approves, and the computer goes in with a computer session", async () => {
    const w = await world();
    expect(w.code).toEqual({
      code: expect.stringMatching(/^[\w-]{22}$/),
      secret: expect.stringMatching(/^[\w-]{43}$/),
      seconds: 60,
    });
    const first = wait(w, "new");
    expect(await (await read(w)).json()).toEqual({ isRead: true });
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

describe("a code that no longer serves", () => {
  it("RF-US-02: a code not read within 60 s expires", async () => {
    const w = await world();
    const waiting = wait(w, "new");
    w.app.setNow("2026-12-16T15:01:00.000Z");
    expect(await codeOf(await read(w))).toEqual([410, "code_expired"]);
    expect(await wait(w, "new")).toBe("expired");
    await w.ask("new", computer({}, w.ip));
    expect(await waiting).toBe("expired");
  });

  it("RF-US-02: once read, the fingerprint has 60 s more", async () => {
    const w = await world();
    w.app.setNow("2026-12-16T15:00:50.000Z");
    await read(w);
    w.app.setNow("2026-12-16T15:01:49.000Z");
    expect((await approve(w)).status).toBe(200);
    w.app.setNow("2026-12-16T15:02:50.000Z");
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
