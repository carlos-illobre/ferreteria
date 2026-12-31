// RF-EM-02 RF-RS-45 (S14 SRV-1): from which screens a report takes no picture by itself.
import { afterEach, expect, it, vi } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { showsSalaries } from "./showsSalaries";

// The screens' table loads every screen (a page is needed): their places are what counts here.
vi.mock("./findScreen", () => {
  const places: Record<string, { id: string; parent?: string }> = {
    ...{ "/payslips": { id: "payslips" }, "/payslip/r1": { id: "payslip", parent: "payslips" } },
    ...{ "/employees": { id: "employees" }, "/employee/ana": { id: "employee", parent: "employees" } },
    ...{ "/business": { id: "business" }, "/pay-scale": { id: "pay-scale" } },
    ...{ "/pay-missing": { id: "pay-missing", parent: "payslips" }, "/sell": { id: "sell" } },
    ...{ "/anomalies": { id: "anomalies" }, "/expenses": { id: "expenses" }, "/reports": { id: "reports" } },
  };
  return { findScreen: (path: string) => places[path] };
});

it.each([
  ...["/payslips", "/payslip/r1", "/employees", "/employee/ana", "/business", "/pay-scale", "/pay-missing"],
  ...["/expenses", "/reports"],
])("S14 SRV-1: %s shows salaries", (path) => {
  expect(showsSalaries(path)).toBe(true);
});

afterEach(() => (myPermissions.value = null));

it("RF-RS-45: Anomalías too, for who sees a receipt's; for anybody else it takes its picture", () => {
  myPermissions.value = new Set(["anomalies.view", "payroll.manage"]);
  expect(showsSalaries("/anomalies")).toBe(true);
  myPermissions.value = new Set(["anomalies.view", "anomalies.resolve", "anomalies.errors"]);
  expect(showsSalaries("/anomalies")).toBe(false);
});

it("RF-EM-02: any other takes its picture", () => {
  expect(showsSalaries("/sell")).toBe(false);
  expect(showsSalaries("/no-such-screen")).toBe(false);
});
