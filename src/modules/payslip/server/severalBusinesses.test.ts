// RF-RS-09 RF-RS-12 RF-RS-31 RF-RS-61 RF-RS-63 (#471): what one business, or one month, has issued does not stop another's; whoever is hired
// again is loaded again; and a receipt takes the place only of one of its own business.
import type { Kysely } from "kysely";
import { describe, expect, it, vi } from "vitest";
import { agreementId } from "../shared/agreementId";
import { factoryScale } from "../shared/scaleContent";
import { voidReceipt } from "./issuedReceipt";
import { openFromOf } from "./openMonths";
import { business, confirm, employee, inWrite, payrollDb, refusal, requireMail } from "./payrollFixtures";
import { receiptBench } from "./receiptFixtures";
import { saveBusiness } from "./saveBusiness";
import { saveEmployee } from "./saveEmployee";
import { saveScale } from "./saveScale";
import type { PayslipTables } from "./tables";

vi.mock("./renderPayslip", () => import("./undrawnFixtures"));

type Db = Kysely<PayslipTables>;

const other = { ...business, legalName: "Otro Comercio S.A.", tradeName: null, taxId: "30-00000002-3" };
const addBusiness = (db: Db, firstMonth: string): Promise<number> =>
  inWrite(db, (write) => saveBusiness(write, { id: "other", seen: null, data: { ...other, firstMonth } }));
const put = (db: Db, [id, seen]: [string, number | null], changes: object): Promise<number> =>
  inWrite(db, async (write) =>
    saveEmployee(
      write,
      { id, seen, data: { ...employee, ...(seen === null ? { email: null } : {}), ...changes } },
      { openFrom: await openFromOf(write.db, id), requireMail },
    ),
  );

describe("two businesses with different first months", () => {
  it("RF-RS-63: once the later one issues, the agreement's data of the other's months are still written", async () => {
    const { db, issue } = await receiptBench();
    await addBusiness(db, "2026-08");
    await issue();
    const openFrom = await openFromOf(db, agreementId);
    expect(openFrom).toBe("2027-01");
    const august = { ...factoryScale, name: "Acuerdo inventado", from: "2026-08" };
    const saveOne = (content: object, seen: number): Promise<number> =>
      inWrite(db, (write) => saveScale(write, { seen, content }, { openFrom }));
    expect(await saveOne(august, 1)).toBe(2);
    // December's was issued with its own: that one, or anything that would rule it, no.
    expect(await refusal(saveOne({ ...factoryScale, name: "Otra" }, 2))).toBe("409 payslip_month_issued");
  });

  it("RF-RS-12: not one that would rule a month issued, though something is written for a later one", async () => {
    const { db, issue } = await receiptBench();
    await issue();
    const openFrom = String(await openFromOf(db, "ana"));
    expect(await confirm(db, ["category", "salesD"], { from: "2027-02", seen: 1, openFrom })).toBe(2);
    const between = confirm(db, ["category", "salesB"], { from: "2026-12", seen: 2, openFrom });
    expect(await refusal(between)).toBe("409 payslip_month_issued");
  });

  it("RF-RS-12: nor for a month before, when nothing is written for the one that was issued", async () => {
    const { db, issue } = await receiptBench();
    await issue();
    const openFrom = await openFromOf(db, "ana");
    await db.deleteFrom("payslip_setting").where("setting", "=", "category").execute();
    const early = confirm(db, ["category", "salesB"], { from: "2026-10", openFrom: String(openFrom) });
    expect(await refusal(early)).toBe("409 payslip_month_issued");
  });
});

it("RF-RS-61 RF-RS-63: a business's datum confirmed only from a later month, already issued, is confirmed for the older one too", async () => {
  const { db, issue } = await receiptBench();
  await issue("2027-01");
  const openFrom = String(await openFromOf(db, "shop"));
  const { version, content } = await db
    .selectFrom("payslip_setting")
    .select(["version", "content"])
    .where("setting", "=", "certificate")
    .executeTakeFirstOrThrow();
  await db.updateTable("payslip_setting").set({ from_month: "2027-01" }).execute();
  const asked = { from: "2026-12", seen: version, openFrom };
  expect(await confirm(db, ["certificate", JSON.parse(content) as never], asked)).toBe(version + 1);
});

describe("hired again", () => {
  it("RF-RS-09: whoever left with receipts issued is loaded again, with the same CUIL and a first day of their own", async () => {
    const { db, issue } = await receiptBench();
    await issue();
    // Still working there: it is the same person twice.
    expect(await refusal(put(db, ["again", null], { startedOn: "2027-05-10" }))).toBe(
      "409 payslip_tax_id_taken",
    );
    await put(db, ["ana", 1], { leftOn: "2027-02-15" });
    // Never two receipts of the same month.
    expect(await refusal(put(db, ["again", null], { startedOn: "2027-02-20" }))).toBe(
      "409 payslip_tax_id_taken",
    );
    expect(await put(db, ["again", null], { startedOn: "2027-05-10" })).toBe(1);
    // Nor do they come to be together by changing one of the two.
    expect(await refusal(put(db, ["ana", 2], { leftOn: null }))).toBe("409 payslip_tax_id_taken");
    expect(await put(db, ["again", 1], { startedOn: "2027-05-11", email: null })).toBe(2);
  });

  it("RF-RS-09: nor is one who comes before the other let in together with them", async () => {
    const db = await payrollDb();
    expect(await refusal(put(db, ["before", null], { startedOn: "2019-03-01" }))).toBe(
      "409 payslip_tax_id_taken",
    );
    expect(await put(db, ["before", null], { startedOn: "2019-03-01", leftOn: "2020-01-31" })).toBe(1);
  });
});

describe("somebody moved to another business after their only receipt was voided", () => {
  const moved = async (when: "before" | "after") => {
    const bench = await receiptBench();
    const { db } = bench;
    await addBusiness(db, "2026-12");
    const id = await bench.issue();
    await bench.step(id, (write, asked) => voidReceipt(write, { ...asked, reason: "Era de otro comercio" }));
    const move = (): Promise<number> => put(db, ["ana", 1], { businessId: "other" });
    if (when === "before") await move();
    const [next = ""] = await bench.make();
    if (when === "after") await move();
    return bench.read(next);
  };

  it.each(["before", "after"] as const)(
    "RF-RS-31: moved %s it was made, the next one does not say it takes the place of the other business's number",
    async (when) => {
      expect(await moved(when)).toMatchObject({ businessId: "other", replaces: null });
    },
  );
});
