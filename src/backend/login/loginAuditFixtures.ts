// Tests only (ADR-0046): how the tests of the sign-in in the audit reach Ferrebress's server: each request from its own
// address, the test user's phone with its fingerprint registered, confirming with it, and the entries' outcomes.
import { entriesOf } from "@backend/app/auditLogFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { softAuthenticator, type SoftAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { ConfirmCode } from "@modules/signin/shared/types";
import { addPhone, asPhone } from "./testPhone";

// Each test from its own address: the failed attempts of one do not block another (ADR-0031 §8).
let lastIp = 0;
export const newIp = (): string => `198.51.100.${100 + (lastIp += 1)}`;

export const request = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", "X-Forwarded-For": newIp(), ...headers },
});
export const phone = (body: unknown): RequestInit => asPhone(request(body));
export const challengeOf = async (response: Response): Promise<string> =>
  ((await response.json()) as { challenge: string }).challenge;

export const post = { method: "POST" };
export const anyone = [{ permission: "signedIn", name: "Lo puede hacer cualquiera que entra" }];
export const outcomes = async (app: TestApp): Promise<[string, string, string | null][]> =>
  (await entriesOf(app.db)).map(({ type, outcome, outcomeCode }) => [type, outcome, outcomeCode]);

// The test user's phone, signed in with Google at 15:00 (testApp's clock), with its fingerprint registered (an entry).
export const phoneWithFingerprint = async (): Promise<[TestApp, SoftAuthenticator]> => {
  const app = await testApp();
  await addPhone(app);
  const key = softAuthenticator();
  const asked = await app.request("/api/login/fingerprint/new", phone({}));
  await app.request("/api/login/fingerprint/save", phone(key.register(await challengeOf(asked))));
  return [app, key];
};

// The code the test user's computer shows to confirm who acts, and what the phone does with it.
export const confirmCode = async (app: TestApp): Promise<string> =>
  ((await (await app.request("/api/login/confirm/code", request({}))).json()) as ConfirmCode).code;

export const onPhone = (app: TestApp, step: string, body: object): Promise<Response> =>
  app.request(`/api/login/qr/${step}`, phone(body));

export const confirmOnPhone = async (app: TestApp, key: SoftAuthenticator): Promise<Response> => {
  const code = await confirmCode(app);
  await onPhone(app, "read", { code });
  const assertion = key.assert(await challengeOf(await onPhone(app, "options", { code })));
  return onPhone(app, "confirm", { code, assertion });
};

export const confirmByFingerprint = async (app: TestApp, key: SoftAuthenticator): Promise<Response> => {
  const asked = await app.request("/api/login/confirm/options", phone({}));
  return app.request("/api/login/confirm/fingerprint", phone(key.assert(await challengeOf(asked))));
};
