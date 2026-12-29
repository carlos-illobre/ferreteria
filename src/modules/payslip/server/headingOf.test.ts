// RF-RS-07 RF-RS-09 RF-RS-32: how the sheet says part time, the first year and a business with its logo.
import { expect, it, vi } from "vitest";
import { business, confirm, employee, requireMail } from "./payrollFixtures";
import { approvedLogo } from "./payslipFixtures";
import { readReceiptPdf } from "./readReceiptPdf";
import { january, receiptBench } from "./receiptFixtures";
import * as render from "./renderPayslip";
import { saveBusiness } from "./saveBusiness";
import { saveEmployee } from "./saveEmployee";
import { saveLogo } from "./saveLogo";

vi.setConfig({ testTimeout: 30_000 });
vi.mock("./renderPayslip", { spy: true });

it("RF-RS-07 RF-RS-32: half hours, one year, and the logo as it was kept", async () => {
  const { db, run, make } = await receiptBench();
  await run((write) => saveLogo(write, { id: "shop", seen: 1, logo: approvedLogo }));
  const recent = { ...employee, startedOn: "2025-12-01" };
  await run((write) =>
    saveEmployee(write, { id: "ana", seen: 1, data: recent }, { openFrom: null, requireMail }),
  );
  await confirm(db, ["seniorityFrom", "2025-12-01"], { seen: 1 });
  await confirm(db, ["hours", { hours: 20.5, fullWeek: 48 }], { seen: 1 });
  const [id = ""] = await make();
  const printed = async (): Promise<unknown> => {
    await readReceiptPdf(db, id, january);
    return vi.mocked(render.renderPayslip).mock.lastCall;
  };
  expect(await printed()).toMatchObject([
    { employee: { seniority: "1 año", hours: "20,5 horas por semana" } },
    { logo: new Uint8Array(approvedLogo) },
  ]);
  // RF-RS-66: without a place of its own, it is paid at its address.
  const plain = { ...business, paymentPlace: null };
  await run((write) => saveBusiness(write, { id: "shop", seen: 2, data: plain }));
  expect(await printed()).toMatchObject([{ paidAt: business.address }, {}]);
});
