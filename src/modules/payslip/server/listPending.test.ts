// RF-RS-11 RF-RS-61 RF-RS-63: what is missing is asked of each employee in the first month they have no receipt of: nobody holds the others back.
import { expect, it, vi } from "vitest";
import type { Kysely } from "kysely";
import { agreementId } from "../shared/agreementId";
import { listPending } from "./listPending";
import { employee, inWrite, payrollDb, requireMail } from "./payrollFixtures";
import { benchOn, receiptBench } from "./receiptFixtures";
import { saveEmployee } from "./saveEmployee";
import type { PayslipTables } from "./tables";

// Drawing a PDF takes seconds on a busy machine, with coverage.
vi.setConfig({ testTimeout: 30_000 });

const today = "2027-02";
const add = (db: Kysely<PayslipTables>, id: string, changes: object): Promise<number> =>
  inWrite(db, (write) =>
    saveEmployee(
      write,
      { id, seen: null, data: { ...employee, email: null, ...changes } },
      { openFrom: null, requireMail },
    ),
  );
const monthsOf = async (db: Kysely<PayslipTables>): Promise<Record<string, string[]>> => {
  const rows = await listPending(db, { today });
  const owners = [...new Set(rows.map(({ ownerId }) => ownerId))];
  return Object.fromEntries(
    owners.map((id) => [
      id,
      [...new Set(rows.filter(({ ownerId }) => ownerId === id).map(({ month }) => month))],
    ]),
  );
};

it("RF-RS-61: somebody loaded late is asked for in their month, and the others in theirs", async () => {
  const { db, issue } = await receiptBench();
  await issue();
  // Ana has December's; nothing of hers is missing in January. Bruno lacks December's.
  await add(db, "bruno", { taxId: "20-00000002-8", name: "Ejemplo, Bruno" });
  await add(db, "carla", { taxId: "27-00000003-0", name: "Ejemplo, Carla", startedOn: "2027-02-10" });
  // Somebody else works there since then: how many it employs is confirmed again, from the first month still open (S14 CTA-3).
  expect(await monthsOf(db)).toEqual({ bruno: ["2026-12"], carla: ["2027-02"], shop: ["2027-01"] });
});

it("RF-RS-11 RF-RS-61: whoever left is asked for only what they worked, and holds nobody back", async () => {
  const db = await payrollDb();
  await add(db, "left", { taxId: "20-00000002-8", name: "Ejemplo, Bruno", leftOn: "2026-11-30" });
  await add(db, "later", { taxId: "27-00000003-0", name: "Ejemplo, Carla", startedOn: "2027-01-10" });
  // What several lack counts from the first month it is lacked in.
  expect(await monthsOf(db)).toEqual({
    ...{ ana: ["2026-12"], later: ["2027-01"], shop: ["2026-12"], [agreementId]: ["2026-12"] },
  });
  const inJanuary = await listPending(db, { month: "2027-01", today });
  expect(new Set(inJanuary.map(({ month }) => month))).toEqual(new Set(["2027-01"]));
  await db.updateTable("payslip_business").set({ first_month: null }).execute();
  // Nobody said the first month: the one it is.
  expect((await monthsOf(db))["ana"]).toEqual([today]);
});

it("RF-RS-61: with everybody's receipts made and everything confirmed nothing is missing", async () => {
  const bench = benchOn(await payrollDb({ isSettled: true }));
  await bench.issue();
  expect(await listPending(bench.db, { today })).toEqual([]);
});
