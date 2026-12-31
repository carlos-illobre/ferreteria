// CU-26 RF-RS-31 (#474): «Hacer otro» tapped twice goes to the draft it made, not to the list.
import { expect, it, vi } from "vitest";
import { anotherMaker } from "./anotherMaker";
import * as api from "./api";

vi.mock("./mocks/api", { spy: true });

const asked = { month: "2026-12", employeeId: "ana" };

it("#474: the second tap, before the first answers, asks for nothing", async () => {
  // As the server answers: the second time nobody lacks one.
  vi.mocked(api.makeReceipts)
    .mockResolvedValueOnce({ ids: ["r9"] })
    .mockResolvedValue({ ids: [] });
  const go = vi.fn();
  const { make, isMaking } = anotherMaker();
  const taps = [make(asked, go), make(asked, go)];
  expect(isMaking.value).toBe(true);
  await Promise.all(taps);
  expect(go.mock.calls).toEqual([["/payslip/r9"]]);
  expect([vi.mocked(api.makeReceipts).mock.calls.length, isMaking.value]).toEqual([1, false]);
});

it("RF-RS-31: made by somebody else meanwhile, it is in the list", async () => {
  vi.mocked(api.makeReceipts).mockResolvedValue({ ids: [] });
  const go = vi.fn();
  await anotherMaker().make(asked, go);
  expect(go).toHaveBeenCalledExactlyOnceWith("/payslips");
});
