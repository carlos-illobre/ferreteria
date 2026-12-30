// Tests only (CU-26, ADR-0063): the page of the receipts as an employee's phone uses it, without a session, each from a network of its own; and a phone made in software, linked to
// the invented employee with the real checks of WebAuthn.
import { expect } from "vitest";
import { type FakeGmail, readMessage } from "@modules/mailer/server/mailerFixtures";
import { apiVersionHeader } from "@modules/request-guard/shared/protocol";
import { type SoftAuthenticator, softAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { PhoneAsk, PhoneCode } from "@shared/payslips/types";
import { apiVersion } from "@shared/api-version";
import { type Payroll, postTo } from "./payslipsFixtures";

let lastNetwork = 0;
export const newNetwork = (): string => `203.0.${(lastNetwork += 1) % 250}.7`;

export const askPage = (
  { app }: Pick<Payroll, "app">,
  path: string,
  { body = {}, ip = newNetwork() }: { body?: unknown; ip?: string } = {},
): Promise<Response> =>
  app.request(`/api/payslips/page/${path}`, {
    ...{ method: "POST", body: JSON.stringify(body) },
    headers: {
      ...{ "Content-Type": "application/json", Cookie: "", "Idempotency-Key": "", "X-Forwarded-For": ip },
      [apiVersionHeader]: String(apiVersion),
    },
  });

const answerOf = async <T>(asked: Promise<Response>): Promise<T> => (await (await asked).json()) as T;

export const newCode = async (payroll: Payroll): Promise<string> =>
  (await answerOf<PhoneCode>(postTo(payroll, "phone/new", { employeeId: payroll.employeeId }))).code;

export const readCode = async (payroll: Payroll, code: string): Promise<PhoneAsk> =>
  answerOf(askPage(payroll, "phone/read", { body: { code } }));

export const registerWith = ({ options }: PhoneAsk, key: SoftAuthenticator): object =>
  key.register((options as { challenge: string }).challenge);

export const linkedPhone = async (payroll: Payroll): Promise<SoftAuthenticator> => {
  const key = softAuthenticator();
  const ask = await readCode(payroll, await newCode(payroll));
  const body = { ticket: ask.ticket, passkey: registerWith(ask, key) };
  const saved = await askPage(payroll, "phone/save", { body });
  expect(saved.status).toBe(200);
  return key;
};

export const openWith = async (
  payroll: Payroll,
  key: SoftAuthenticator,
  token: string,
): Promise<Response> => {
  const { challenge } = await answerOf<{ challenge: string }>(askPage(payroll, "challenge"));
  return askPage(payroll, "open", { body: { token, assertion: key.assert(challenge) } });
};

export const outcome = async (answer: Response): Promise<string> =>
  `${answer.status} ${String(((await answer.json()) as { code?: string }).code)}`;

// The token in the last mail of a receipt.
export const lastToken = ({ gmail }: { gmail: FakeGmail }): string => {
  const { parts } = readMessage(String(gmail.messages.at(-1)));
  const [, afterMark] = parts
    .map(({ body }) => String(body))
    .join("")
    .split("/recibo#");
  return String(afterMark).replace(/\s[^]*$/, "");
};
