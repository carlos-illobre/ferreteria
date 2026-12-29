// What a send refuses, the cap of the day, and what goes only once (ADR-0062 §3 to §5, RF-CR-07, RF-CR-09, RF-CR-11 to RF-CR-13), against an invented Gmail.
import { describe, expect, it, vi } from "vitest";
import { aPdf, fakeGmail, mailBench, noteOrder, noteUse } from "./mailerFixtures";
import { readMails } from "./readMails";
import { sendMail, type MailOrder, type MailSender } from "./sendMail";
import { settleMails } from "./settleMails";

const mailsOf = { useId: "note", targetId: "n1" };

describe("what is not even tried", () => {
  it("RF-CR-12: where it does not send, Google is never asked, with or without keys, and it is kept as not sent", async () => {
    const gmail = fakeGmail();
    for (const changes of [{ canSend: false }, { canSend: false, account: null }]) {
      const { sender } = await mailBench(gmail, changes);
      expect(await sendMail(sender, noteOrder())).toMatchObject({
        mail: { state: "notSent", endedAt: "2026-12-16T15:00:00.000Z" },
      });
    }
    expect(gmail.asked).toEqual([]);
  });

  interface Refused {
    changes?: Partial<MailSender>;
    order?: Partial<MailOrder<{ title: string }>>;
    refused: string;
  }
  const png = { ...aPdf, type: "image/png" } as const;
  const { use, params, to, targetId, askedBy } = noteOrder();
  const bare = { use, params, to, targetId, askedBy };
  it.each<[string, Refused]>([
    ["without a mailbox (RF-CR-13)", { changes: { account: null }, refused: "notConnected" }],
    [
      "to two addresses (ADR-0062 §5)",
      { order: { to: "a@ejemplo.com, b@ejemplo.com" }, refused: "badAddress" },
    ],
    ["another kind of attachment", { order: { attachment: png }, refused: "badAttachment" }],
    [
      "one too big (RF-CR-07)",
      { order: { attachment: { ...aPdf, bytes: new Uint8Array(101) } }, refused: "badAttachment" },
    ],
    [
      "one its use does not have",
      { order: { use: { ...noteUse, attachment: null } }, refused: "badAttachment" },
    ],
  ])("%s: refused, and nothing is written", async (_name, { changes, order, refused }) => {
    const gmail = fakeGmail();
    const { sender } = await mailBench(gmail, changes);
    expect(await sendMail(sender, noteOrder(order))).toEqual({ refused });
    expect([gmail.asked, await readMails(sender, mailsOf)]).toEqual([[], []]);
  });

  it("RF-CR-07: without the attachment of its use it is refused; a use without one goes alone", async () => {
    const { sender } = await mailBench(fakeGmail());
    expect(await sendMail(sender, bare)).toEqual({ refused: "badAttachment" });
    const alone = { ...bare, use: { ...noteUse, attachment: null } };
    expect(await sendMail(sender, alone)).toMatchObject({ mail: { state: "sent", attachmentName: null } });
  });

  it("RF-CR-11: past the cap of the day it is refused; the next day it goes", async () => {
    const gmail = fakeGmail();
    const { sender, setNow } = await mailBench(gmail);
    for (const targetId of ["n1", "n2", "n3"]) await sendMail(sender, noteOrder({ targetId }));
    expect(await sendMail(sender, noteOrder())).toEqual({ refused: "dayLimit" });
    setNow("2026-12-17T00:00:00.000Z");
    expect(await sendMail(sender, noteOrder())).toMatchObject({ mail: { state: "sent" } });
    expect(gmail.messages).toHaveLength(4);
  });
});

describe("twice, and a stop in the middle", () => {
  it("RF-CR-09: two at once send one, and both get the same; afterwards it can go again", async () => {
    const gmail = fakeGmail();
    const { sender } = await mailBench(gmail);
    const [one, other] = await Promise.all([sendMail(sender, noteOrder()), sendMail(sender, noteOrder())]);
    expect(gmail.messages).toHaveLength(1);
    expect([one, other].map((answer) => "mail" in answer && answer.mail.id)).toEqual(["m001", "m001"]);
    await sendMail(sender, noteOrder());
    expect((await readMails(sender, mailsOf)).map(({ id }) => id)).toEqual(["m002", "m001"]);
  });

  it("RF-CR-09: two of different things do not wait for each other, nor does one about nothing", async () => {
    const gmail = fakeGmail();
    const { sender } = await mailBench(gmail);
    await Promise.all([sendMail(sender, noteOrder()), sendMail(sender, noteOrder({ targetId: null }))]);
    expect(gmail.messages).toHaveLength(2);
    expect(await readMails(sender, { useId: "note", targetId: null })).toHaveLength(1);
  });

  it("RF-CR-09: when its end cannot be written after Google took it, nobody knows: it answers so, and asking again sends no other", async () => {
    const gmail = fakeGmail();
    const { sender } = await mailBench(gmail);
    const broken = vi.spyOn(sender.db, "updateTable").mockImplementationOnce(() => {
      throw new Error("database is locked");
    });
    const answer = await sendMail(sender, noteOrder());
    expect(broken).toHaveBeenCalledTimes(1);
    expect(answer).toMatchObject({ mail: { id: "m001", state: "unknown", failure: null } });
    expect(await sendMail(sender, noteOrder())).toMatchObject({ mail: { id: "m001", state: "sending" } });
    expect(gmail.messages).toHaveLength(1);
  });

  it("ADR-0062 §3: what a stop left on its way is unknown at start", async () => {
    const { sender } = await mailBench(fakeGmail());
    await sendMail(sender, noteOrder());
    await sender.db.updateTable("mail").set({ state: "sending", ended_at: null }).execute();
    await settleMails(sender.db, { now: sender.clock() });
    expect(await readMails(sender, mailsOf)).toMatchObject([
      { state: "unknown", endedAt: "2026-12-16T15:00:00.000Z" },
    ]);
  });

  it("ADR-0062 §3: one whose end could not be written shows as unknown after a while, and another may go", async () => {
    const gmail = fakeGmail();
    const { sender, setNow } = await mailBench(gmail);
    await sendMail(sender, noteOrder());
    await sender.db.updateTable("mail").set({ state: "sending", ended_at: null }).execute();
    expect(await readMails(sender, mailsOf)).toMatchObject([{ state: "sending" }]);
    setNow("2026-12-16T15:00:41.000Z");
    expect(await readMails(sender, mailsOf)).toMatchObject([{ state: "unknown" }]);
    await sendMail(sender, noteOrder());
    expect((await readMails(sender, mailsOf)).map(({ state }) => state)).toEqual(["sent", "unknown"]);
  });
});
