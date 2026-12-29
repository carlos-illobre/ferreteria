// RF-RS-12 RF-RS-25 ADR-0061 §4: what is approved and issued is what was seen, also who it is of and what its sheet says of them.
import { describe, expect, it, vi } from "vitest";
import type { Contents, SettingId } from "../shared/settings";
import { approveReceipt } from "./approveReceipt";
import { recalculate } from "./changeReceipt";
import { issueReceipt } from "./issueReceipt";
import { sendToReview } from "./moveReceipt";
import { business, confirm, employee, refusal, requireMail } from "./payrollFixtures";
import { type Bench, payment, receiptBench, today } from "./receiptFixtures";
import { saveBusiness } from "./saveBusiness";
import { saveEmployee } from "./saveEmployee";

vi.mock("./renderPayslip", () => import("./undrawnFixtures"));

const person =
  (changes: object) =>
  ({ run }: Bench): Promise<unknown> =>
    run((write) =>
      saveEmployee(
        write,
        { id: "ana", seen: 1, data: { ...employee, ...changes } },
        { openFrom: null, requireMail },
      ),
    );
const shop =
  (changes: object) =>
  ({ run }: Bench): Promise<unknown> =>
    run((write) => saveBusiness(write, { id: "shop", seen: 1, data: { ...business, ...changes } }));
const datum =
  <S extends SettingId>(setting: S, content: Contents[S]) =>
  ({ db }: Bench): Promise<unknown> =>
    confirm(db, [setting, content], { seen: 1 });
// Every datum of the new business is the one the old one had, so no line changes.
const moved = async ({ run, db }: Bench): Promise<void> => {
  const other = { ...business, legalName: "Otro Comercio S.A.", taxId: "30-00000002-3" };
  await run((write) => saveBusiness(write, { id: "other", seen: null, data: other }));
  const rows = await db.selectFrom("payslip_setting").selectAll().where("owner_id", "=", "shop").execute();
  await db
    .insertInto("payslip_setting")
    .values(rows.map((row) => ({ ...row, owner_id: "other" })))
    .execute();
  await person({ businessId: "other" })({ run, db } as Bench);
};

// The years are asked again (S14 CTA-2), and once they are confirmed the sheet still says another day.
const started = async (bench: Bench): Promise<void> => {
  await person({ startedOn: "2021-12-02" })(bench);
  await datum("seniorityFrom", "2021-12-02")(bench);
};

const changes: [string, (bench: Bench) => Promise<unknown>][] = [
  ["the name", person({ name: "Otro, Nombre" })],
  ["the CUIL", person({ taxId: "20-00000002-8" })],
  ["the file number", person({ file: "999" })],
  ["the first day", started],
  ["the business they are in", moved],
  ["the category", datum("category", "salesA")],
  ["the years", datum("seniorityFrom", "2020-12-01")],
  ["the hours", datum("hours", { hours: 24, fullWeek: 48 })],
  ["the bank of the deposits", datum("depositBank", "Otro Banco")],
  ["the business's name", shop({ legalName: "Otro Nombre S.R.L." })],
  ["its trade name", shop({ tradeName: null })],
  ["its CUIT", shop({ taxId: "30-00000002-3" })],
  ["its address", shop({ address: "Otra Calle 456" })],
  ["where it pays", shop({ paymentPlace: "En el local" })],
];

describe("what was seen", () => {
  it.each(changes)(
    "ADR-0061 §4: %s changed: neither approved nor issued until it is worked out and approved again",
    async (_, changeIt) => {
      const bench = await receiptBench();
      const { make, step, read } = bench;
      const [id = ""] = await make();
      await step(id, sendToReview);
      await step(id, approveReceipt);
      expect(await read(id)).toMatchObject({ isOutdated: false });
      await changeIt(bench);
      expect(await read(id)).toMatchObject({ isOutdated: true });
      const issue = step(id, (write, asked) => issueReceipt(write, { ...asked, payment }, { today }));
      expect(await refusal(issue)).toBe("409 payslip_outdated");
      await step(id, recalculate);
      expect(await read(id)).toMatchObject({ isOutdated: false, status: "review" });
      await step(id, approveReceipt);
      await step(id, (write, asked) => issueReceipt(write, { ...asked, payment }, { today }));
    },
  );

  it("ADR-0061 §4: nor is it approved with what changed since it was sent", async () => {
    const bench = await receiptBench();
    const [id = ""] = await bench.make();
    await bench.step(id, sendToReview);
    await person({ name: "Otro, Nombre" })(bench);
    expect(await refusal(bench.step(id, approveReceipt))).toBe("409 payslip_outdated");
  });
});
