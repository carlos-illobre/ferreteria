// The harness of the computer's QR tests (RF-US-02, ADR-0031 §4): a computer without session showing a new code,
// the user's phone signed in with Google today with its fingerprint registered, and the steps of each, each test from
// its own address. The fingerprint's answers are made up (testPhone.ts); the file mocks @simplewebauthn/server.
import { testApp, type TestApp } from "@backend/app/testApp";
import type { CodeStep, ComputerCode } from "@modules/signin/shared/types";
import { addPasskey, addPhone, asPhone, assertion } from "./testPhone";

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
export const phone = (body: unknown, ip: string): RequestInit => asPhone(post(body, ip));

export interface World {
  app: TestApp;
  ip: string;
  code: ComputerCode;
  ask: (path: string, init: RequestInit) => Promise<Response>;
}

// A computer showing a new code; the user's phone signed in with Google today.
export const world = async (): Promise<World> => {
  const app = await testApp();
  await addPhone(app);
  await addPasskey(app, app.userId);
  const ip = newIp();
  const ask = (path: string, init: RequestInit): Promise<Response> =>
    app.request(`/api/login/qr/${path}`, init);
  const code = (await (await ask("new", computer({}, ip))).json()) as ComputerCode;
  return { app, ip, code, ask };
};

export const read = ({ ask, code, ip }: World, init = phone({ code: code.code }, ip)): Promise<Response> =>
  ask("read", init);
// The phone asks for the challenge kept with the code, then answers it with the fingerprint.
export const askFingerprint = (
  { ask, code, ip }: World,
  headers: Record<string, string> = {},
): Promise<Response> => ask("options", asPhone(post({ code: code.code }, ip, headers)));
export const answer = ({ ask, code, ip }: World, headers: Record<string, string> = {}): Promise<Response> =>
  ask("approve", asPhone(post({ code: code.code, assertion: assertion() }, ip, headers)));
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
