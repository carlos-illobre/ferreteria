// The harness of the computer's QR tests (RF-US-02, ADR-0031 §4): a computer without session showing a new code,
// the user's phone signed in today with its fingerprint registered, and the steps of each, each test from its own
// address. The fingerprint's answers are made up (passkeyFixtures.ts); the test files mock @simplewebauthn/server.
import type { CodeStep, ComputerCode } from "../shared/types";
import { addPasskey, assertion } from "./passkeyFixtures";
import { testHost, type TestHost } from "./signinFixtures";

// Each test from its own address: the failed attempts of one do not block another (ADR-0031 §8).
let lastIp = 0;
const newIp = (): string => `198.51.100.${(lastIp += 1)}`;

export const post = (body: unknown, ip: string, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "X-Forwarded-For": ip, ...headers },
});
// A computer without session.
export const computer = (body: unknown, ip: string): RequestInit => post(body, ip, { Cookie: "" });

export interface World {
  host: TestHost;
  ip: string;
  code: ComputerCode;
  // The phone's cookie.
  phoneCookie: string;
  // The last challenge its browser was given.
  challenge?: string;
  ask: (path: string, init: RequestInit) => Promise<Response>;
}

// The requests of that phone (headers given win).
export const asPhone = ({ phoneCookie }: World, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { Cookie: phoneCookie, ...init.headers },
});
export const phone = (w: World, body: unknown, ip: string): RequestInit => asPhone(w, post(body, ip));

// A computer showing a new code; the user's phone signed in today, with its fingerprint.
export const world = async (): Promise<World> => {
  const host = await testHost();
  const { cookie: phoneCookie } = await host.enter("u1", "phone");
  await addPasskey(host.db, "u1");
  const ip = newIp();
  const ask = async (path: string, init: RequestInit): Promise<Response> =>
    host.app.request(`/qr/${path}`, init);
  const code = (await (await ask("new", computer({}, ip))).json()) as ComputerCode;
  return { host, ip, code, phoneCookie, ask };
};

export const read = (w: World, init = phone(w, { code: w.code.code }, w.ip)): Promise<Response> =>
  w.ask("read", init);
// The phone asks for the challenge kept with the code, then answers it with the fingerprint.
export const askFingerprint = async (w: World, headers: Record<string, string> = {}): Promise<Response> => {
  const response = await w.ask("options", asPhone(w, post({ code: w.code.code }, w.ip, headers)));
  w.challenge = ((await response.clone().json()) as { challenge?: string }).challenge ?? "";
  return response;
};
export const answer = (
  w: World,
  headers: Record<string, string> = {},
  passkey = "made-up-credential",
): Promise<Response> => {
  const body = { code: w.code.code, assertion: assertion(passkey, w.challenge) };
  return w.ask("approve", asPhone(w, post(body, w.ip, headers)));
};
export const approve = async (w: World, headers: Record<string, string> = {}): Promise<Response> => {
  await askFingerprint(w, headers);
  return answer(w, headers);
};
export const enter = ({ ask, code, ip }: World, secret = code.secret): Promise<Response> =>
  ask("enter", computer({ secret }, ip));
export const wait = async (
  { ask, code, ip }: World,
  after: "new" | "read",
  secret = code.secret,
): Promise<CodeStep> =>
  ((await (await ask("wait", computer({ secret, after }, ip))).json()) as { step: CodeStep }).step;
export const codeOf = async (response: Response): Promise<[number, string]> => [
  response.status,
  ((await response.json()) as { code: string }).code,
];
