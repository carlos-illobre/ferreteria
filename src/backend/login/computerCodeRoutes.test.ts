// The computer's QR as Ferrebress mounts the sign-in module (ADR-0053 §4; RF-US-02, CU-01 «entrar en la laptop»),
// through its own server and with the real WebAuthn checks: the routes validate their bodies, the phone tells when the
// computer asked on the shop's clock, and the computer goes in as the Ferrebress account that approved it. The
// operations themselves: the module's own tests.
import { describe, expect, it } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { softAuthenticator, type SoftAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { ComputerCode } from "@modules/signin/shared/types";
import { addPhone, asPhone } from "./testPhone";

// Each test from its own address: the failed attempts of one do not block another (ADR-0031 §8).
let lastIp = 0;
const newIp = (): string => `198.51.100.${200 + (lastIp += 1)}`;

const post = (body: unknown, ip: string, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", "X-Forwarded-For": ip, ...headers },
});
const computer = (body: unknown, ip: string): RequestInit => post(body, ip, { Cookie: "" });
const phone = (body: unknown, ip: string): RequestInit => asPhone(post(body, ip));
const challengeOf = async (response: Response): Promise<string> =>
  ((await response.json()) as { challenge: string }).challenge;

// The test user's phone, signed in with Google at 15:00 (testApp's clock), with its fingerprint registered.
const phoneWithFingerprint = async (): Promise<[TestApp, SoftAuthenticator]> => {
  const app = await testApp();
  await addPhone(app);
  const key = softAuthenticator();
  const asked = await app.request("/api/login/fingerprint/new", phone({}, newIp()));
  await app.request("/api/login/fingerprint/save", phone(key.register(await challengeOf(asked)), newIp()));
  return [app, key];
};

describe("the computer's QR in Ferrebress", () => {
  it("RF-US-02, CU-01: the phone sees the shop's time, approves, and the computer goes in as that account", async () => {
    const [app, key] = await phoneWithFingerprint();
    const ip = newIp();
    const ask = (path: string, init: RequestInit): Promise<Response> =>
      app.request(`/api/login/qr/${path}`, init);
    const code = (await (await ask("new", computer({}, ip))).json()) as ComputerCode;
    expect(await (await ask("read", phone({ code: code.code }, ip))).json()).toEqual({
      computer: { browser: null, system: null, askedAt: "12:00", isSameNetwork: true, purpose: "enter" },
      isSignedIn: true,
    });
    const asked = await ask("options", phone({ code: code.code }, ip));
    const assertion = key.assert(await challengeOf(asked));
    expect(await (await ask("approve", phone({ code: code.code, assertion }, ip))).json()).toEqual({
      isApproved: true,
      phone: "in",
    });
    expect(await (await ask("wait", computer({ secret: code.secret, after: "read" }, ip))).json()).toEqual({
      step: "approved",
    });
    const entered = await ask("enter", computer({ secret: code.secret }, ip));
    const cookie = String(entered.headers.getSetCookie()[0]).replace(/;.*/, "");
    const account = await app.request("/api/login/account", { headers: { Cookie: cookie } });
    expect([account.status, await account.json()]).toMatchObject([
      200,
      { account: { email: "user@example.com" } },
    ]);
  });

  it.each([
    ["read", { code: "too-short" }],
    ["options", { code: 7 }],
    ["approve", { code: "AbCdEfGhIjKlMnOpQrSt-_", assertion: {} }],
    ["wait", { secret: "x".repeat(43), after: "approved" }],
    ["enter", {}],
  ])("ADR-0028 §3: %s with a body that does not match answers 400", async (path, body) => {
    const app = await testApp();
    const response = await app.request(`/api/login/qr/${path}`, phone(body, newIp()));
    expect([response.status, await response.json()]).toMatchObject([400, { code: "invalid_body" }]);
  });
});
