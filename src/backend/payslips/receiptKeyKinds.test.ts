// RF-RS-67 ADR-0063 ADR-0053: the key of an employee's phone enters nowhere, and the key of an account opens no receipt.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SoftAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { Payroll } from "./payslipsFixtures";
import { issuedToMail, type Mailing } from "./receiptMailFixtures";
import { askPage, lastToken, openWith, outcome } from "./receiptPageFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const closed = "403 receipt_closed";
const sent = async (): Promise<{ mailing: Mailing; token: string }> => {
  const mailing = await issuedToMail();
  await mailing.send();
  return { mailing, token: lastToken(mailing) };
};
const challengeOf = async (payroll: Payroll): Promise<string> =>
  ((await (await askPage(payroll, "challenge")).json()) as { challenge: string }).challenge;
// The public key of a phone made in software, as the server keeps it.
const keptKey = async (payroll: Payroll, id: string) =>
  payroll.app.db
    .selectFrom("payslip_phone")
    .select(["id", "public_key", "counter", "transports", "linked_at"])
    .where("id", "=", id)
    .executeTakeFirstOrThrow();

describe("the two kinds of key", () => {
  const approve = async (payroll: Payroll, key: SoftAuthenticator): Promise<string> => {
    const post = (path: string, body: object): Promise<Response> =>
      payroll.app.request(`/api/login/${path}`, {
        ...{ method: "POST", body: JSON.stringify(body) },
        headers: { "Content-Type": "application/json", Cookie: "", "Idempotency-Key": "" },
      });
    const made = (await (await post("qr/new", {})).json()) as { code: string };
    const options = (await (await post("qr/options", { code: made.code })).json()) as { challenge: string };
    const answer = await post("qr/approve", { code: made.code, assertion: key.assert(options.challenge) });
    expect(answer.headers.getSetCookie()).toEqual([]);
    return outcome(answer);
  };

  it("the phone of an employee, who is even asked for with the computer's code, enters nowhere", async () => {
    const { mailing } = await sent();
    expect(await approve(mailing, mailing.phone)).toBe("403 fingerprint_rejected");
  });

  it("the key an account signs in with opens no receipt, and a challenge of one is not good for the other", async () => {
    const { mailing, token } = await sent();
    const { id } = mailing.phone.assert("eA") as { id: string };
    const { linked_at, ...key } = await keptKey(mailing, id);
    const { db, userId } = mailing.app;
    await db
      .insertInto("passkey")
      .values({ ...key, user_id: userId, created_at: linked_at })
      .execute();
    await db.deleteFrom("payslip_phone").execute();
    expect(await outcome(await openWith(mailing, mailing.phone, token))).toBe(closed);
    // As a real account's key now, a challenge of the receipts' page approves no computer.
    const post = (path: string, body: object): Promise<Response> =>
      mailing.app.request(`/api/login/${path}`, {
        ...{ method: "POST", body: JSON.stringify(body) },
        headers: { "Content-Type": "application/json", Cookie: "", "Idempotency-Key": "" },
      });
    const { code } = (await (await post("qr/new", {})).json()) as { code: string };
    await post("qr/options", { code });
    const assertion = mailing.phone.assert(await challengeOf(mailing));
    expect(await outcome(await post("qr/approve", { code, assertion }))).toBe("403 fingerprint_rejected");
    // With its own challenge it does: what was refused was the challenge, not the key.
    const own = (await (await post("qr/options", { code })).json()) as { challenge: string };
    const right = { code, assertion: mailing.phone.assert(own.challenge) };
    expect((await post("qr/approve", right)).status).toBe(200);
  });
});
