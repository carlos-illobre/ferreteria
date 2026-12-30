// RF-RS-69 RF-CR-08 ADR-0063: which link is good when a receipt is sent more than once.
import { afterEach, describe, expect, it, vi } from "vitest";
import { noAnswer } from "@modules/mailer/server/mailerFixtures";
import { issuedToMail, type Mailing } from "./receiptMailFixtures";
import { lastToken, openWith, outcome } from "./receiptPageFixtures";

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

describe("sending again", () => {
  it("RF-RS-69: the new link opens it and the one before does not", async () => {
    const { mailing, token } = await sent();
    mailing.app.setNow("2026-12-16T15:01:00.000Z");
    await mailing.send();
    const other = lastToken(mailing);
    expect(other).not.toBe(token);
    expect(await outcome(await openWith(mailing, mailing.phone, token))).toBe("403 receipt_closed");
    expect((await openWith(mailing, mailing.phone, other)).status).toBe(200);
    expect((await mailing.read()).mail?.sent.map(({ link }) => link?.state)).toEqual(["live", "ended"]);
  });

  it("RF-RS-69: one that did not go out leaves the one before as it was; one that may have gone does not", async () => {
    let answer: () => Response | Promise<Response> = () => Response.json({});
    const mailing = await issuedToMail({ send: () => answer() });
    await mailing.send();
    const token = lastToken(mailing);
    const opens = async (): Promise<number> => (await openWith(mailing, mailing.phone, token)).status;
    answer = () => Response.json({}, { status: 400 });
    mailing.app.setNow("2026-12-16T15:01:00.000Z");
    expect(await (await mailing.send()).json()).toMatchObject({ state: "failed" });
    expect(await opens()).toBe(200);
    await mailing.app.db.deleteFrom("public_setting").execute();
    expect(await outcome(await mailing.send())).toBe("409 mail_not_connected");
    expect(await opens()).toBe(200);
  });

  it("RF-CR-08 RF-RS-69: when nobody knows whether it went out, its link is the good one; and if how it went cannot be written, it is still sent once", async () => {
    const mailing = await issuedToMail({ send: noAnswer });
    expect(await (await mailing.send()).json()).toMatchObject({ state: "unknown" });
    expect((await openWith(mailing, mailing.phone, lastToken(mailing))).status).toBe(200);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failing = await issuedToMail({
      send: async () => {
        await failing.app.db.schema.alterTable("payslip_link").renameColumn("mail_id", "gone").execute();
        return Response.json({});
      },
    });
    expect(await (await failing.send()).json()).toMatchObject({ state: "sent" });
    expect(failing.gmail.messages).toHaveLength(1);
  });
});
