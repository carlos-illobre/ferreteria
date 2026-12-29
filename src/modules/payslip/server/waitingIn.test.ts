// CU-26 RF-RS-11 RF-RS-30: the months whose receipts can be made, and how many wait for theirs.
import { expect, it } from "vitest";
import { employee, inWrite, payslipTestDb, requireMail } from "./payrollFixtures";
import { receiptBench } from "./receiptFixtures";
import { saveEmployee } from "./saveEmployee";
import { monthsToMake } from "./waitingIn";

it("CU-26: the months that ended and lack some; with none, the one it is", async () => {
  const { db, make } = await receiptBench();
  const months = (today: string): Promise<unknown> => monthsToMake(db, today);
  expect(await months("2026-11-30")).toEqual([]);
  expect(await months("2026-12-29")).toEqual([{ month: "2026-12", count: 1 }]);
  expect(await months("2027-01-04")).toEqual([{ month: "2026-12", count: 1 }]);
  await make();
  expect(await months("2027-01-04")).toEqual([{ month: "2027-01", count: 1 }]);
  await make("2027-01");
  expect(await months("2027-01-04")).toEqual([]);
  // Somebody loaded late does not hold the next month back.
  const late = { ...employee, taxId: "20-00000002-8", email: null };
  await inWrite(db, (write) =>
    saveEmployee(write, { id: "bruno", seen: null, data: late }, { openFrom: null, requireMail }),
  );
  expect(await months("2027-03-04")).toEqual([
    ...[
      { month: "2026-12", count: 1 },
      { month: "2027-01", count: 1 },
      { month: "2027-02", count: 2 },
    ],
  ]);
});

it("RF-RS-30: nobody loaded any business: nothing to make", async () => {
  expect(await monthsToMake(await payslipTestDb(), "2027-01-04")).toEqual([]);
});
