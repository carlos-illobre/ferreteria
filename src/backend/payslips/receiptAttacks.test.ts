// RF-RS-67 to RF-RS-70 ADR-0063: what somebody with only part of it gets: the link, a phone of somebody else, or either once something changed.
import { afterEach, describe, expect, it, vi } from "vitest";
import { anEmployee, type Payroll, postTo } from "./payslipsFixtures";
import { issuedToMail, type Mailing } from "./receiptMailFixtures";
import { askPage, lastToken, linkedPhone, openWith, outcome } from "./receiptPageFixtures";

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
const coworkerOf = async (payroll: Payroll): Promise<Payroll> => {
  const data = { ...anEmployee, businessId: payroll.businessId, taxId: "20-00000002-8", file: "002" };
  const added = await postTo(payroll, "employee", { id: null, seen: null, data });
  return { ...payroll, employeeId: ((await added.json()) as { id: string }).id };
};
const challengeOf = async (payroll: Payroll): Promise<string> =>
  ((await (await askPage(payroll, "challenge")).json()) as { challenge: string }).challenge;

describe("with somebody else's phone", () => {
  it("a coworker's linked phone does not open it, nor saying the owner's key id, nor marks it as opened", async () => {
    const { mailing, token } = await sent();
    const coworker = await linkedPhone(await coworkerOf(mailing));
    expect(await outcome(await openWith(mailing, coworker, token))).toBe(closed);
    const { id, rawId } = mailing.phone.assert("eA") as { id: string; rawId: string };
    const swapped = { ...coworker.assert(await challengeOf(mailing)), id, rawId };
    expect(await outcome(await askPage(mailing, "open", { body: { token, assertion: swapped } }))).toBe(
      closed,
    );
    // With the owner's rawId only.
    const half = { ...coworker.assert(await challengeOf(mailing)), rawId };
    expect(await outcome(await askPage(mailing, "open", { body: { token, assertion: half } }))).toBe(closed);
    expect((await mailing.read()).mail?.sent[0]?.link?.openedAt).toBeNull();
    expect((await openWith(mailing, mailing.phone, token)).status).toBe(200);
  });

  it("a phone is taken off only as its own employee's", async () => {
    const { mailing, token } = await sent();
    const { id } = mailing.phone.assert("eA") as { id: string };
    const { employeeId } = await coworkerOf(mailing);
    expect((await postTo(mailing, "phone/unlink", { employeeId, phoneId: id })).status).toBe(404);
    expect((await openWith(mailing, mailing.phone, token)).status).toBe(200);
  });
});

describe("once something changed", () => {
  it("another address, or another CUIL and back, end the link; one who left still opens theirs", async () => {
    const { mailing, token } = await sent();
    const { employeeId: id, businessId } = mailing;
    const data = { ...anEmployee, businessId };
    const left = await postTo(mailing, "employee", { id, seen: 1, data: { ...data, leftOn: "2026-12-31" } });
    expect(left.status).toBe(200);
    expect((await openWith(mailing, mailing.phone, token)).status).toBe(200);
    expect((await postTo(mailing, "email", { id, seen: 2, email: "otra@ejemplo.com" })).status).toBe(200);
    expect(await outcome(await openWith(mailing, mailing.phone, token))).toBe(closed);
    // Back to the first address: the old link stays ended.
    expect((await postTo(mailing, "email", { id, seen: 3, email: anEmployee.email })).status).toBe(200);
    expect(await outcome(await openWith(mailing, mailing.phone, token))).toBe(closed);
  });

  it("CUIL changed and set back: neither the phone nor the link come back", async () => {
    const { mailing, token } = await sent();
    const { employeeId: id, businessId } = mailing;
    const data = { ...anEmployee, businessId };
    expect(
      (await postTo(mailing, "employee", { id, seen: 1, data: { ...data, taxId: "20-00000002-8" } })).status,
    ).toBe(200);
    expect((await postTo(mailing, "employee", { id, seen: 2, data })).status).toBe(200);
    expect(await outcome(await openWith(mailing, mailing.phone, token))).toBe(closed);
    expect(await mailing.app.db.selectFrom("payslip_phone").selectAll().execute()).toEqual([]);
  });

  it("voided through its own action, it closes", async () => {
    const { mailing, token } = await sent();
    const voided = await postTo(mailing, "receipt/void", { id: mailing.id, seen: 5, reason: "Mal cargado" });
    expect(voided.status).toBe(200);
    expect(await outcome(await openWith(mailing, mailing.phone, token))).toBe(closed);
  });
});
