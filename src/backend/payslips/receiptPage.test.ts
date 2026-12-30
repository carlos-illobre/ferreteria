// Opening the receipt of a mail, against the real server (CU-26, RF-RS-40, RF-RS-68, RF-RS-70, ADR-0063): only a phone of its employee, and one same answer for everything else.
import { afterEach, describe, expect, it, vi } from "vitest";
import { softAuthenticator } from "@modules/signin/server/softAuthenticator";
import { privatePageHeaders } from "@shared/payslips/privatePageHeaders";
import { issuedToMail, type Mailing } from "./receiptMailFixtures";
import { askPage, lastToken, openWith } from "./receiptPageFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const sent = async (): Promise<{ mailing: Mailing; token: string }> => {
  const mailing = await issuedToMail();
  await mailing.send();
  return { mailing, token: lastToken(mailing) };
};

describe("opening a receipt", () => {
  it("RF-RS-68 RF-RS-70: the employee's phone gets the PDF as it was issued, without a password, and with the headers that keep it nowhere", async () => {
    const { mailing, token } = await sent();
    const opened = await openWith(mailing, mailing.phone, token);
    const kept = await mailing.app.request(`/api/payslips/receipt/${mailing.id}/pdf`);
    const pdf = Buffer.from(await opened.arrayBuffer());
    expect(pdf.equals(Buffer.from(await kept.arrayBuffer()))).toBe(true);
    expect(pdf.toString("latin1")).not.toContain("/Encrypt");
    const headers = Object.fromEntries(opened.headers);
    expect(headers).toMatchObject({
      ...{ "content-type": "application/pdf", "x-receipt-until": "2027-01-15" },
      "content-disposition": 'attachment; filename="recibo.pdf"',
      ...{ "x-robots-tag": "noindex, nofollow, noarchive", "referrer-policy": "no-referrer" },
      ...{ "x-content-type-options": "nosniff", "x-frame-options": "DENY" },
      "content-security-policy": privatePageHeaders["Content-Security-Policy"],
    });
    expect(headers["cache-control"]).toContain("no-store");
    expect(opened.headers.getSetCookie()).toEqual([]);
  });

  it("RF-RS-40: the receipt says when it was opened, the first time; asking for a challenge is not opening it", async () => {
    const { mailing, token } = await sent();
    const linkNow = async (): Promise<unknown> => (await mailing.read()).mail?.sent[0]?.link;
    const live = { state: "live", expiresAt: "2027-01-16T02:59:59.999Z" };
    await askPage(mailing, "challenge");
    expect(await linkNow()).toEqual({ ...live, openedAt: null });
    mailing.app.setNow("2026-12-30T13:15:00.000Z");
    expect((await openWith(mailing, mailing.phone, token)).status).toBe(200);
    mailing.app.setNow("2026-12-31T13:15:00.000Z");
    expect((await openWith(mailing, mailing.phone, token)).status).toBe(200);
    // While the counter's session lasts.
    mailing.app.setNow("2026-12-16T15:20:00.000Z");
    expect(await linkNow()).toEqual({ ...live, openedAt: "2026-12-30T13:15:00.000Z" });
  });

  it("RF-RS-70: one same answer for whatever does not open: no such link, somebody else's phone, expired, voided", async () => {
    const { mailing, token } = await sent();
    const refused = async (answer: Response): Promise<string> =>
      JSON.stringify([answer.status, await answer.text(), [...answer.headers].sort()]);
    const answers = [
      await refused(await openWith(mailing, mailing.phone, "0".repeat(40))),
      await refused(await openWith(mailing, mailing.phone, "")),
      await refused(await openWith(mailing, softAuthenticator(), token)),
    ];
    // An assertion that answers no challenge given, or the same one twice.
    const { challenge } = (await (await askPage(mailing, "challenge")).json()) as { challenge: string };
    const assertion = mailing.phone.assert(challenge);
    const send = (body: object): Promise<Response> => askPage(mailing, "open", { body: { token, ...body } });
    expect((await send({ assertion })).status).toBe(200);
    answers.push(await refused(await send({ assertion })));
    answers.push(await refused(await send({ assertion: mailing.phone.assert("b3Rybw") })));
    // Signed by another key, with the id of the linked one.
    const other = (await (await askPage(mailing, "challenge")).json()) as { challenge: string };
    const { id, rawId } = mailing.phone.assert("eA") as { id: string; rawId: string };
    const forged = { ...softAuthenticator().assert(other.challenge), id, rawId };
    answers.push(await refused(await send({ assertion: forged })));
    mailing.app.setNow("2027-01-16T03:00:00.000Z");
    answers.push(await refused(await openWith(mailing, mailing.phone, token)));
    mailing.app.setNow("2026-12-16T15:10:00.000Z");
    expect((await openWith(mailing, mailing.phone, token)).status).toBe(200);
    // The phone still opens; the receipt is what is no longer good.
    await mailing.app.db.updateTable("payslip_receipt").set({ status: "voided" }).execute();
    answers.push(await refused(await openWith(mailing, mailing.phone, token)));
    expect(new Set(answers).size).toBe(1);
    expect(answers[0]).toContain("receipt_closed");
    expect(answers[0]).not.toMatch(/Ana|Tornillo|diciembre|2026-12/);
  });
});
