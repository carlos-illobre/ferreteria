// RF-RS-31 RF-RS-69 (#480): a receipt voided in the same instant its mail is going out: the mail may leave, but its link opens
// nothing, and the voided receipt says whom to tell.
import { afterEach, expect, it, vi } from "vitest";
import { postTo } from "./payslipsFixtures";
import { issuedToMail } from "./receiptMailFixtures";
import { lastToken, openWith, outcome } from "./receiptPageFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("RF-RS-69: voided while Google takes the mail, nobody opens it", async () => {
  const mailing = await issuedToMail({
    send: async () => {
      const { version: seen } = await mailing.read();
      const voided = await postTo(mailing, "receipt/void", { id: mailing.id, seen, reason: "Mal cargado" });
      expect(voided.status).toBe(200);
      return Response.json({});
    },
  });
  expect(await (await mailing.send()).json()).toMatchObject({ state: "sent" });
  expect(await outcome(await openWith(mailing, mailing.phone, lastToken(mailing)))).toBe(
    "403 receipt_closed",
  );
  const { status, mail } = await mailing.read();
  expect([status, mail?.sent.map(({ state }) => state)]).toEqual(["voided", ["sent"]]);
});
