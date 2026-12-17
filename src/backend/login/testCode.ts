// The harness of the computer's QR tests (RF-US-02, ADR-0031 §4): a computer without session showing a new code,
// the user's phone signed in with Google today, and the steps of each, each test from its own address.
import { testApp, type TestApp } from "@backend/app/testApp";
import type { CodeStep, ComputerCode } from "@shared/login/types";
import { addPhone, asPhone } from "./testPhone";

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
  const ip = newIp();
  const ask = (path: string, init: RequestInit): Promise<Response> =>
    app.request(`/api/login/qr/${path}`, init);
  const code = (await (await ask("new", computer({}, ip))).json()) as ComputerCode;
  return { app, ip, code, ask };
};

export const read = ({ ask, code, ip }: World, init = phone({ code: code.code }, ip)): Promise<Response> =>
  ask("read", init);
export const approve = ({ ask, code, ip }: World, init = phone({ code: code.code }, ip)): Promise<Response> =>
  ask("approve", init);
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
