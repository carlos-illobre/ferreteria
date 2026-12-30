// The computer's QR as Ferrebress mounts the sign-in module (ADR-0053 §4; RF-US-02, CU-01 «entrar en la laptop»),
// through its own server and with the real WebAuthn checks: the routes validate their bodies, the phone tells when the
// computer asked on the shop's clock, and the computer goes in as the Ferrebress account that approved it. The
// operations themselves: the module's own tests.
import { describe, expect, it } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { softAuthenticator, type SoftAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { ComputerCode } from "@modules/signin/shared/types";
import { hashToken } from "@modules/signin/server/hashToken";
import { shownEntries } from "@backend/app/shownEntryFixtures";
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

  it("RF-US-06: a code asked by a computer already in, to connect a phone, never lets that computer in as who approved it", async () => {
    const [app, key] = await phoneWithFingerprint();
    const ip = newIp();
    // The computer of another person, with its session: an employee's.
    const other = "00000000-0000-7000-8000-0000000000aa";
    await app.db
      .insertInto("authorized_user")
      .values({ id: other, email: "otra@example.com", created_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    const Cookie = "__Host-session=employee-token";
    await app.db
      .insertInto("session")
      .values({
        token_hash: hashToken("employee-token"),
        user_id: other,
        device: "computer",
        unlocked_until: "2026-12-20T15:00:00.000Z",
        created_at: "2026-12-16T15:00:00.000Z",
        expires_at: "2026-12-20T15:00:00.000Z",
      } as never)
      .execute();
    const pc = (path: string, body: unknown) => app.request(`/api/login/${path}`, post(body, ip, { Cookie }));
    const me = async (cookie: string) =>
      (
        (await (await app.request("/api/login/account", { headers: { Cookie: cookie } })).json()) as {
          account?: { email: string };
        }
      ).account?.email;
    expect(await me(Cookie)).toBe("otra@example.com");
    const code = (await (await pc("connect/code", {})).json()) as ComputerCode;
    await (await app.request("/api/login/qr/read", phone({ code: code.code }, ip))).json();
    const assertion = key.assert(
      await challengeOf(await app.request("/api/login/qr/options", phone({ code: code.code }, ip))),
    );
    // Not even sent where a computer is let in.
    const toEnter = await app.request("/api/login/qr/approve", phone({ code: code.code, assertion }, ip));
    expect(toEnter.status).toBe(410);
    const again = key.assert(
      await challengeOf(await app.request("/api/login/qr/options", phone({ code: code.code }, ip))),
    );
    const connected = await app.request(
      "/api/login/qr/connect",
      phone({ code: code.code, assertion: again }, ip),
    );
    expect(await connected.json()).toEqual({ isApproved: true, phone: "in" });
    const entered = await pc("qr/enter", { secret: code.secret });
    expect([entered.status, entered.headers.getSetCookie()]).toEqual([410, []]);
    expect(await me(Cookie)).toBe("otra@example.com");
    const texts = (await shownEntries(app.db)).map((entry) => entry.text);
    expect(texts).toContain("Entró en el celular con la huella, para conectarlo a una compu");
    expect(texts).not.toContain("Dejó entrar una compu con la huella");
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
