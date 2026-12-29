// The receipts against the real server (CU-26, RF-RS-13, RF-RS-25 to RF-RS-31, RF-RS-43 to RF-RS-46, RF-RS-51): from the draft to the signed
// paper, and who may take each step.
import { describe, expect, it, vi } from "vitest";
import type { PermissionId } from "@modules/access/shared/types";
import type { ReceiptData, ReceiptsData } from "@shared/payslips/types";
import { aBusiness, everyPayroll, type Payroll, postTo, readFrom, settledApp } from "./payslipsFixtures";

vi.mock("@modules/payslip/server/renderPayslip", () => import("@modules/payslip/server/undrawnFixtures"));

const review: PermissionId[] = ["payroll.review"];
const manage: PermissionId[] = [...review, "payroll.manage"];
const news = {
  ...{
    absences: 0,
    extraMinutes50: 120,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};
const payment = { paidOn: "2026-12-11", lastDeposit: { on: "2026-12-10", month: "2026-11" } };

const made = async (): Promise<Payroll & { id: string; read: () => Promise<ReceiptData> }> => {
  const payroll = await settledApp();
  const { ids } = (await (await postTo(payroll, "receipts/make", { month: "2026-12" })).json()) as {
    ids: [string];
  };
  const [id] = ids;
  return { ...payroll, id, read: async () => (await readFrom(payroll, `receipt/${id}`)) as ReceiptData };
};
const bodies: Record<string, object> = {
  "receipt/news": { news },
  "receipt/amounts": { amounts: { bonus: 0, incomeTax: 100 } },
  "receipt/correct": { correction: { line: "basic", written: { cents: 100_000_000, reason: "Prueba" } } },
  "receipt/issue": { payment },
  "receipt/sign": { signedOn: null },
  "receipt/void": { reason: "Prueba" },
};
const stepsOf = [
  "news",
  "amounts",
  "correct",
  "recalculate",
  "review",
  "draft",
  "approve",
  "issue",
  "sign",
  "void",
  "delete",
];

describe("the receipts", () => {
  it("CU-26: made, filled in, reviewed, approved, issued, signed and voided, each step from the version seen", async () => {
    const payroll = await made();
    const { app, id, read, businessId } = payroll;
    expect(await readFrom(payroll, "receipts")).toMatchObject({
      toMake: [],
      receipts: [{ id, businessName: aBusiness.tradeName, status: "draft", businessId }],
    } satisfies Partial<Record<keyof ReceiptsData, unknown>>);
    const step = async (what: string, more: object = {}): Promise<number> => {
      const { version: seen } = await read();
      return (await postTo(payroll, `receipt/${what}`, { id, seen, ...bodies[`receipt/${what}`], ...more }))
        .status;
    };
    // RF-RS-04: December waits for its yearly bonus.
    expect(await step("amounts")).toBe(200);
    const draft = await app.request(`/api/payslips/receipt/${id}/pdf`);
    expect([draft.headers.get("Content-Type"), draft.headers.get("Cache-Control")]).toEqual([
      "application/pdf",
      expect.stringContaining("no-store"),
    ]);
    for (const what of [
      "news",
      "review",
      "correct",
      "amounts",
      "recalculate",
      "draft",
      "review",
      "approve",
      "issue",
    ])
      expect([what, await step(what)]).toEqual([what, 200]);
    expect(await read()).toMatchObject({
      status: "issued",
      number: "00000001",
      issuedOn: "2026-12-16",
      today: "2026-12-16",
    });
    expect(await step("sign", { signedOn: "2026-12-16" })).toBe(200);
    expect(await step("sign")).toBe(200);
    expect(await step("delete")).toBe(409);
    expect(await step("void")).toBe(200);
    expect(await readFrom(payroll, "receipts")).toMatchObject({
      toMake: [{ month: "2026-12", count: 1 }],
      receipts: [{ status: "voided", number: "00000001" }],
    });
  });

  it("RF-RS-51: a draft goes away, and so does somebody without receipts", async () => {
    const payroll = await made();
    const { id, employeeId, businessId } = payroll;
    // Without a trade name, by its legal one.
    const plain = { id: businessId, seen: 1, data: { ...aBusiness, tradeName: null } };
    await postTo(payroll, "business", plain);
    expect(await readFrom(payroll, "receipts")).toMatchObject({
      receipts: [{ businessName: aBusiness.legalName }],
    });
    expect((await postTo(payroll, "receipt/delete", { id, seen: 1 })).status).toBe(200);
    expect((await postTo(payroll, "employee/delete", { id: employeeId, seen: 1 })).status).toBe(200);
    expect(await readFrom(payroll, "people")).toMatchObject({ employees: [] });
  });
});

describe("who may take each step (RF-RS-45, RF-RS-46)", () => {
  const allowed = async (permissions: PermissionId[]): Promise<string[]> => {
    const payroll = await made();
    await payroll.become(permissions);
    const found: string[] = [];
    // Nobody has seen that version: whoever may gets a 409, and nothing changes.
    for (const what of stepsOf) {
      const asked = { id: payroll.id, seen: 99, ...bodies[`receipt/${what}`] };
      if ((await postTo(payroll, `receipt/${what}`, asked)).status !== 403) found.push(what);
    }
    return found;
  };

  it("RF-RS-45: who only reviews writes amounts, corrects and approves: neither prepares, issues, signs nor voids", async () => {
    expect(await allowed(review)).toEqual(["amounts", "correct", "recalculate", "approve"]);
  });

  it("RF-RS-45: who prepares does not issue nor void; who issues does it all", async () => {
    expect(stepsOf.filter((what) => !["issue", "void"].includes(what))).toEqual(await allowed(manage));
    expect(await allowed(everyPayroll)).toEqual(stepsOf);
  });

  it("RF-RS-46: issuing and voiding ask to confirm who acts; the others do not", async () => {
    const payroll = await made();
    await payroll.become(everyPayroll, { isConfirmed: false });
    const codeOf = async (what: string): Promise<string> => {
      const asked = { id: payroll.id, seen: 99, ...bodies[`receipt/${what}`] };
      return String(
        ((await (await postTo(payroll, `receipt/${what}`, asked)).json()) as { code: string }).code,
      );
    };
    expect(await Promise.all(["issue", "void", "approve", "sign"].map(codeOf))).toEqual([
      ...["confirm_needed", "confirm_needed", "payslip_changed", "payslip_changed"],
    ]);
  });

  it("RF-RS-45: without a permission of salaries, neither the list, a receipt nor its PDF", async () => {
    const payroll = await made();
    await payroll.become([]);
    for (const path of ["receipts", `receipt/${payroll.id}`, `receipt/${payroll.id}/pdf`])
      expect((await payroll.app.request(`/api/payslips/${path}`)).status).toBe(403);
    expect((await postTo(payroll, "receipts/make", { month: "2026-12" })).status).toBe(403);
  });
});
