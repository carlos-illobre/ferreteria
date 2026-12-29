// RF-RS-20 to RF-RS-22 RF-RS-57 RF-RS-62: what the screens say of the pay scale and of the pay on top, and confirming what comes proposed.
import { describe, expect, it, vi } from "vitest";
import { factoryScale } from "@modules/payslip/shared/scaleContent";
import type { SettingView } from "@modules/payslip/shared/payrollViews";
import type { SettingId } from "@modules/payslip/shared/settings";
import * as api from "./api";
import { basicIn } from "./basicIn";
import { confirmPending } from "./confirmPending";
import { fixedIn } from "./fixedIn";
import { groupsOf } from "./groupsOf";
import { sayOfEmployee } from "./sayOfEmployee";
import { scaleNotice } from "./scaleNotice";

vi.mock("./mocks/api", { spy: true });

describe("the pay scale", () => {
  it("RF-RS-22: says which agreement it is of, until when it reaches and whether someone confirmed it", async () => {
    const data = await api.getScale();
    const known = "Empleados de Comercio, acuerdo del 27/10/2026. Llega hasta 05/2027.";
    expect(scaleNotice(data)).toBe(`${known} Confirmada el 03/11/2026.`);
    expect(scaleNotice({ ...data, state: "proposed", savedAt: null })).toBe(`${known} Falta confirmarla.`);
    expect(scaleNotice({ ...data, state: "missing", scale: null })).toBe(
      "Ninguna escala llega a este mes. Hasta cargar una, no se aprueba ningún recibo.",
    );
  });

  it("RF-RS-20: a category's basic pay and the sums of a month; none in a month it does not have", () => {
    expect([basicIn(factoryScale, "salesB", "2026-12"), fixedIn(factoryScale, "2026-12")]).toEqual([
      132_309_100, 10_000_000,
    ]);
    expect([basicIn(factoryScale, "salesB", "2027-06"), basicIn(null, "salesB", "2026-12")]).toEqual([
      null,
      null,
    ]);
  });
});

it("RF-RS-61: what is missing goes by whose it is, in the order it comes", () => {
  expect(groupsOf(["ana 1", "shop 1", "ana 2"], (row) => String(row.split(" ")[0]))).toEqual([
    ["ana", ["ana 1", "ana 2"]],
    ["shop", ["shop 1"]],
  ]);
});

it("RF-RS-57: what an employee's data say, with how much the pay on top is and how many years they have", async () => {
  const { settings, ordinary } = await api.getEmployee("bruno");
  const say = (id: SettingId, content?: unknown): string => {
    const view = settings.find(({ setting }) => setting === id) as SettingView;
    return sayOfEmployee({ month: "2026-12", ordinary })({ ...view, ...(content ? { content } : {}) });
  };
  expect(say("agreedKind")).toBe("$ 709.398,93 · A cuenta de futuros aumentos");
  expect(say("agreedKind", { kind: "voluntary", extra: 100 })).toBe("$ 1 · Adicional voluntario");
  expect(say("seniorityFrom")).toBe("15/03/2024 · 2 años");
  expect(say("seniorityFrom", "2025-12-31")).toBe("31/12/2025 · 1 año");
  expect(say("seniorityFrom", "2026-12-01")).toBe("01/12/2026");
  expect(say("hours")).toBe("48, jornada completa");
  const kind = settings.find(({ setting }) => setting === "agreedKind") as SettingView;
  expect(sayOfEmployee({ month: "2026-12", ordinary: null })(kind)).toBe("A cuenta de futuros aumentos");
});

it("RF-RS-62: what comes proposed is confirmed as it is, from this month on", async () => {
  const row = {
    ownerId: "ana",
    ownerName: "Ana Ejemplo",
    state: "proposed",
    version: 3,
    month: "2026-12",
  } as const;
  await confirmPending({ ...row, setting: "category", content: "salesB" }, "a-key");
  expect(api.saveSetting).toHaveBeenCalledWith(
    { ownerId: "ana", setting: "category", seen: 3, from: "2026-12", content: "salesB" },
    "a-key",
  );
  await confirmPending({ ...row, setting: "scale", content: factoryScale }, "a-key");
  expect(api.saveScale).toHaveBeenCalledWith({ seen: 3, content: factoryScale }, "a-key");
});
