// RF-RS-39 ADR-0061 §5: the receipt that leaves by mail: closed with the DNI, never twice the same, and only of an issued one.
import { expect, it, vi } from "vitest";
import { dniOf, lockedReceipt } from "./lockedReceipt";
import { refusal } from "./payrollFixtures";
import { receiptBench } from "./receiptFixtures";
import * as render from "./renderPayslip";
import { renderPayslip as undrawn } from "./undrawnFixtures";

vi.setConfig({ testTimeout: 30_000 });
vi.mock("./renderPayslip", { spy: true });

it.each([
  ["27-00000001-4", "1"],
  ["20-07123456-0", "7123456"],
  ["20-31234567-0", "31234567"],
])("RF-RS-39: the DNI of the CUIL %s is %s, as people write it", (taxId, dni) => {
  expect(dniOf(taxId)).toBe(dni);
});

it("RF-RS-39: it is encrypted, two are never alike, and nothing of the receipt changes", async () => {
  const bench = await receiptBench();
  // Only the ones that leave by mail are drawn.
  vi.mocked(render.renderPayslip).mockImplementationOnce(undrawn);
  const id = await bench.issue();
  const { version: seen } = await bench.read(id);
  const locked = () => bench.run((write) => lockedReceipt(write, { id, seen }));
  const [one, other] = [await locked(), await locked()];
  expect(one).toMatchObject({ month: "2026-12", number: 1 });
  for (const { pdf } of [one, other]) expect(pdf.toString("latin1")).toMatch(/\/Encrypt\b/);
  expect(one.pdf.equals(other.pdf)).toBe(false);
  expect((await bench.read(id)).version).toBe(seen);
  const [draft] = await bench.make("2027-01");
  const early = bench.run((write) => lockedReceipt(write, { id: String(draft), seen: 1 }));
  expect(await refusal(early)).toBe("409 payslip_wrong_step");
});
