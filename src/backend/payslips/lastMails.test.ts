// What the list says of a receipt sent more than once (CU-26, RF-RS-43, RF-CR-08): never «No salió» of one that went out, or may have.
import { afterEach, describe, expect, it, vi } from "vitest";
import { noAnswer } from "@modules/mailer/server/mailerFixtures";
import type { ReceiptsData } from "@shared/payslips/types";
import { readFrom } from "./payslipsFixtures";
import { issuedToMail } from "./receiptMailFixtures";

vi.mock("@modules/payslip/server/renderPayslip", () => import("@modules/payslip/server/undrawnFixtures"));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("a receipt sent more than once", () => {
  it("RF-RS-43: one that went out is not hidden by a later one that did not", async () => {
    let isFirst = true;
    const send = (): Response => {
      const status = isFirst ? 200 : 400;
      isFirst = false;
      return Response.json({}, { status });
    };
    const mailing = await issuedToMail({ send });
    await mailing.send();
    mailing.app.setNow("2026-12-16T15:01:00.000Z");
    expect(await (await mailing.send()).json()).toMatchObject({ state: "failed" });
    expect((await mailing.read()).mail?.sent.map(({ state }) => state)).toEqual(["failed", "sent"]);
    const { receipts } = (await readFrom(mailing, "receipts")) as ReceiptsData;
    expect(receipts[0]?.mail?.state).toBe("sent");
  });

  it("S15 RF-RS-43 RF-CR-08: one that may have gone out is not hidden by a later one that did not", async () => {
    let isFirst = true;
    const send = (): Response | Promise<Response> => {
      if (!isFirst) return Response.json({}, { status: 400 });
      isFirst = false;
      return noAnswer();
    };
    const mailing = await issuedToMail({ send });
    expect(await (await mailing.send()).json()).toMatchObject({ state: "unknown" });
    mailing.app.setNow("2026-12-16T15:01:00.000Z");
    expect(await (await mailing.send()).json()).toMatchObject({ state: "failed" });
    const inList = async (): Promise<unknown> =>
      ((await readFrom(mailing, "receipts")) as ReceiptsData).receipts[0]?.mail;
    expect(await inList()).toEqual({ state: "unknown", askedAt: "2026-12-16T15:00:00.000Z" });
    // Still on its way.
    const first = mailing.app.db.updateTable("mail").where("state", "=", "unknown");
    await first.set({ state: "sending", asked_at: "2026-12-16T15:00:59.000Z" }).execute();
    expect(await inList()).toEqual({ state: "sending", askedAt: "2026-12-16T15:00:59.000Z" });
  });
});
