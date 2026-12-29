// RF-RS-50 RF-RS-52: nothing speaks of the salaries while their section is not on the menu.
import { afterEach, expect, it, vi } from "vitest";
import { isPayrollOpen } from "./isPayrollOpen";

const coming = vi.hoisted(() => new Set<string>());
vi.mock("./comingGroups", () => ({ comingGroups: coming }));
afterEach(() => coming.clear());

it("RF-RS-50 RF-RS-52: open once its permissions are offered", () => {
  expect(isPayrollOpen()).toBe(true);
  coming.add("Recibos de sueldo");
  expect(isPayrollOpen()).toBe(false);
});
