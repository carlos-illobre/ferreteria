// Tests only (ADR-0046): how the tests of the sign-in in the audit reach Ferrebress's server: each request from its own
// address, the test user's phone with its fingerprint registered, confirming with it, and the entries' outcomes.
import { entriesOf } from "@backend/app/auditLogFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { softAuthenticator, type SoftAuthenticator } from "@modules/signin/server/softAuthenticator";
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

export const confirmByFingerprint = async (app: TestApp, key: SoftAuthenticator): Promise<Response> => {
  const asked = await app.request("/api/login/confirm/options", phone({}));
  return app.request("/api/login/confirm/fingerprint", phone(key.assert(await challengeOf(asked))));
};

// testApp's clock, in seconds: Google asked for the account at that moment.
export const justNow = Date.parse("2026-12-16T15:00:00.000Z") / 1000;
