// CU-26, ADR-0037, RF-RS-45: a salary receipt approved and not issued once the days to pay are over opens its anomaly, only for who has the
// salaries' permission, and closes when the receipt moves on.
import { describe, expect, it, vi } from "vitest";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import type { ReceiptData } from "@shared/payslips/types";
import { dailyTask } from "@backend/daily/unissuedReceipts";
import { type Payroll, postTo, readFrom, settledApp } from "./payslipsFixtures";

vi.mock("@modules/payslip/server/renderPayslip", () => import("@modules/payslip/server/undrawnFixtures"));

const runOn = ({ app }: Payroll, instant: string): Promise<void> =>
  dailyTask({ db: app.db, filesDir: app.filesDir, clock: () => new Date(instant) });
const late = "2027-01-07T15:00:00.000Z";
const anomalies = ({ app }: Payroll) =>
  app.db
    .selectFrom("anomaly")
    .select(["type", "subject", "data", "origin_id", "user_id", "closed_at"])
    .where("type", "=", "receiptUnissued")
    .execute();

const approved = async (): Promise<Payroll & { id: string; step: (what: string) => Promise<number> }> => {
  const payroll = await settledApp();
  const made = await postTo(payroll, "receipts/make", { month: "2026-12" });
  const [id] = ((await made.json()) as { ids: [string] }).ids;
  const step = async (what: string): Promise<number> => {
    const { version: seen } = (await readFrom(payroll, `receipt/${id}`)) as ReceiptData;
    const more = what === "amounts" ? { amounts: { bonus: 0 } } : {};
    return (await postTo(payroll, `receipt/${what}`, { id, seen, ...more })).status;
  };
  for (const what of ["amounts", "review", "approve"]) expect(await step(what)).toBe(200);
  return { ...payroll, id, step };
};

describe("a receipt approved and not issued", () => {
  it("CU-26: opens once, with its month and nothing of whose it is", async () => {
    const payroll = await approved();
    await runOn(payroll, "2027-01-06T15:00:00.000Z");
    expect(await anomalies(payroll)).toEqual([]);
    await runOn(payroll, late);
    await runOn(payroll, "2027-01-08T15:00:00.000Z");
    expect(await anomalies(payroll)).toEqual([
      {
        ...{
          type: "receiptUnissued",
          subject: "diciembre de 2026",
          data: JSON.stringify({ month: "2026-12" }),
        },
        ...{ origin_id: payroll.id, user_id: null, closed_at: null },
      },
    ]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(payroll.app))[0]).toMatchObject({
      ...{ title: "Recibo de sueldo sin emitir", kind: "payroll", origin: `/payslip/${payroll.id}` },
      what: "diciembre de 2026 · aprobado, y ya pasaron los días hábiles para pagar",
    });
  });

  it("CU-03: closes when it goes back, and approved again it is another case", async () => {
    const payroll = await approved();
    await runOn(payroll, late);
    expect(await payroll.step("draft")).toBe(200);
    expect(await anomalies(payroll)).toEqual([expect.objectContaining({ closed_at: expect.any(String) })]);
    await runOn(payroll, late);
    expect(await anomalies(payroll)).toHaveLength(1);
  });
});
