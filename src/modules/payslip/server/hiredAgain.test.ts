// RF-RS-09 RF-RS-11: hired again with the same CUIL, over receipts really worked out: the first period stays as it was, the numbers go on,
// and since when the seniority counts is asked, saying there was one before (LCT art. 18).
import { expect, it, vi } from "vitest";
import { listPending } from "./listPending";
import { openFromOf } from "./openMonths";
import type { Kysely } from "kysely";
import type { OwnedDatum } from "../shared/payrollViews";
import { readSettings } from "./readSettings";
import type { PayslipTables } from "./tables";
import { confirm, employee, inWrite, payrollDb, requireMail } from "./payrollFixtures";
import { receiptBench } from "./receiptFixtures";
import { saveEmployee } from "./saveEmployee";
import { waitingIn } from "./waitingIn";

vi.mock("./renderPayslip", () => import("./undrawnFixtures"));

type Db = Kysely<PayslipTables>;

const hiredAgain = async () => {
  const bench = await receiptBench();
  const { db } = bench;
  const first = await bench.issue();
  const put = (id: string, seen: number | null, data: object): Promise<number> =>
    inWrite(db, async (write) =>
      saveEmployee(
        write,
        { id, seen, data: { ...employee, ...data } },
        { openFrom: await openFromOf(write.db, id), requireMail },
      ),
    );
  await put("ana", 1, { leftOn: "2026-12-31" });
  await put("again", null, { startedOn: "2027-01-01" });
  return { bench, db, first, put };
};

it("RF-RS-09: each month waits for one of the two, and the first period's receipt is as it was", async () => {
  const { bench, db, first } = await hiredAgain();
  expect((await waitingIn(db, "2027-01")).map(({ id }) => id)).toEqual(["again"]);
  expect((await waitingIn(db, "2026-12")).map(({ id }) => id)).toEqual([]);
  expect(await bench.read(first)).toMatchObject({ employeeId: "ana", status: "issued", number: "00000001" });
  expect(await bench.make("2027-01")).toHaveLength(1);
});

const seniorityOf = async (db: Db): Promise<OwnedDatum | undefined> =>
  (await listPending(db, { today: "2027-01" })).find(
    ({ ownerId, setting }) => ownerId === "again" && setting === "seniorityFrom",
  );
const earlier = [{ startedOn: "2021-12-01", leftOn: "2026-12-31" }];

it("RF-RS-09 RF-RS-60: since when the seniority counts is asked, saying they worked there before; no date is proposed", async () => {
  const { bench, db } = await hiredAgain();
  expect(await seniorityOf(db)).toMatchObject({ state: "missing", content: null, earlier });
  const shown = (await readSettings(db, "again", "2027-01")).find(
    ({ setting }) => setting === "seniorityFrom",
  );
  expect(shown).toMatchObject({ state: "missing", content: null, earlier });
  // The draft is worked out all the same, and nobody approves it until it is answered.
  const [id = ""] = await bench.make("2027-01");
  expect((await bench.read(id)).pending).toContain("seniorityFrom");
  await confirm(db, ["seniorityFrom", "2021-12-01"], { ownerId: "again", from: "2027-01" });
  expect(await seniorityOf(db)).toBeUndefined();
});

it("RF-RS-60: answered, it is asked again if the time before changes; somebody who worked there once is not asked so", async () => {
  const { db, put } = await hiredAgain();
  await confirm(db, ["seniorityFrom", "2027-01-01"], { ownerId: "again", from: "2027-01" });
  expect(await seniorityOf(db)).toBeUndefined();
  await put("before", null, { startedOn: "2015-03-02", leftOn: "2018-07-31" });
  expect(await seniorityOf(db)).toMatchObject({
    earlier: [{ startedOn: "2015-03-02", leftOn: "2018-07-31" }, ...earlier],
  });
  const ana = (await readSettings(await payrollDb(), "ana", "2026-12")).find(
    ({ setting }) => setting === "seniorityFrom",
  );
  expect(ana).toMatchObject({ state: "proposed", content: "2021-12-01" });
  expect(ana).not.toHaveProperty("earlier");
});

it("RF-RS-12: whatever is written for an earlier month, an issued receipt's own data are not ruled by it", async () => {
  const { db } = await hiredAgain();
  for (const from of ["2026-10", "2026-11", "2026-12"]) {
    const openFrom = String(await openFromOf(db, "ana"));
    const seen = (
      await db
        .selectFrom("payslip_setting")
        .select("version")
        .where("setting", "=", "category")
        .orderBy("version", "desc")
        .executeTakeFirstOrThrow()
    ).version;
    const done = await confirm(db, ["category", "salesB"], { from, seen, openFrom }).then(
      () => "ok",
      (error: { code: string }) => error.code,
    );
    expect([from, done]).toEqual([from, from === "2026-12" ? "payslip_month_issued" : "ok"]);
  }
});
