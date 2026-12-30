// The harness of the tests of confirming a computer with the phone (RF-US-29, ADR-0047 §8): a computer already in as
// u1, showing its code to confirm; u1's phone signed in today with its fingerprint; and the steps of each. The
// fingerprint's answers are made up (passkeyFixtures.ts); the test files mock @simplewebauthn/server.
import type { CodeStep, ConfirmCode } from "../shared/types";
import { codeOf } from "./computerCodeFixtures";
import { addPasskey, assertion } from "./passkeyFixtures";
import { testHost, type TestHost } from "./signinFixtures";

// Each test from its own address: the failed attempts of one do not block another (ADR-0031 §8).
let lastIp = 0;

export interface Counter {
  host: TestHost;
  ip: string;
  // The computer's cookie, the phone's, and the code the computer shows.
  computer: string;
  phone: string;
  code: ConfirmCode;
  // The last challenge the phone was given.
  challenge?: string;
}

export const askCode = async (host: TestHost, cookie: string, ip: string): Promise<ConfirmCode> =>
  (await (await host.post("/confirm/code", { cookie, ip })).json()) as ConfirmCode;

export const counter = async ({ hasFingerprint = true } = {}): Promise<Counter> => {
  const host = await testHost();
  const ip = `203.0.113.${(lastIp += 1)}`;
  const { cookie: computer } = await host.enter("u1", "computer");
  const { cookie: phone } = await host.enter("u1", "phone");
  if (hasFingerprint) await addPasskey(host.db, "u1");
  return { host, ip, computer, phone, code: await askCode(host, computer, ip) };
};

// The phone of someone else the host lets in, with their own fingerprint.
export const otherPhone = async ({ host }: Counter): Promise<string> => {
  host.accounts.set("u2", { email: "usuario2@ejemplo.com", isRemoved: false });
  await addPasskey(host.db, "u2", "other-credential");
  return (await host.enter("u2", "phone")).cookie;
};

// The phone's steps with the code the computer shows: another phone's with its cookie («» without a session), and
// another person's fingerprint with its passkey.
const send = (
  { host, ip }: Counter,
  path: string,
  sent: { cookie: string; body: object },
): Promise<Response> => host.post(`/qr/${path}`, { ip, ...sent });

export const read = (at: Counter, cookie = at.phone): Promise<Response> =>
  send(at, "read", { cookie, body: { code: at.code.code } });
export const refuse = (at: Counter, cookie = at.phone): Promise<Response> =>
  send(at, "refuse", { cookie, body: { code: at.code.code } });
export const askFingerprint = async (at: Counter, cookie = at.phone): Promise<Response> => {
  const response = await send(at, "options", { cookie, body: { code: at.code.code } });
  at.challenge = ((await response.clone().json()) as { challenge?: string }).challenge ?? "";
  return response;
};

export interface Hand {
  cookie?: string;
  passkey?: string;
}
const answerAt =
  (path: string) =>
  (at: Counter, { cookie = at.phone, passkey }: Hand = {}): Promise<Response> =>
    send(at, path, { cookie, body: { code: at.code.code, assertion: assertion(passkey, at.challenge) } });
export const answer = answerAt("confirm");
// The same fingerprint sent where a computer is let in.
export const answerToEnter = answerAt("approve");
export const answerToConnect = answerAt("connect");

export const approve = async (at: Counter, hand: Hand = {}): Promise<Response> => {
  await read(at, hand.cookie);
  await askFingerprint(at, hand.cookie);
  return answer(at, hand);
};

// What the computer hears of its code, on its own channel.
export const wait = async (
  { host, ip, code }: Counter,
  after: "new" | "read",
  secret = code.secret,
): Promise<CodeStep> => {
  const response = await host.post("/qr/wait", { cookie: "", ip, body: { secret, after } });
  return ((await response.json()) as { step: CodeStep }).step;
};

// The sessions that are confirmed, and how.
export const confirmations = ({ host }: Counter): Promise<object[]> =>
  host.db
    .selectFrom("session")
    .select(["user_id", "device", "confirmed_until", "confirmed_with"])
    .where("confirmed_until", "is not", null)
    .execute();

export { codeOf };
