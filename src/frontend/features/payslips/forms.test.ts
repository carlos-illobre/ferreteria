// RF-RS-07 RF-RS-09 RF-RS-20 RF-RS-21 RF-RS-63: what is typed of an employee, a business and a pay scale, and how each is found and called.
import { describe, expect, it } from "vitest";
import { factoryScale } from "@modules/payslip/shared/scaleContent";
import { amountsText } from "./amountsText";
import { businessDraftOf } from "./businessDraftOf";
import { businessOf } from "./businessOf";
import { employeeDraftOf } from "./employeeDraftOf";
import { employeeOf } from "./employeeOf";
import { formatCents } from "./formatCents";
import { monthsFrom } from "./monthsFrom";
import { monthWords } from "./monthWords";
import { plainName } from "./plainName";
import { scaleDraftOf } from "./scaleDraftOf";
import { scaleOf } from "./scaleOf";
import { scaleProblems } from "./scaleProblems";

describe("an employee (RF-RS-09)", () => {
  const typed = {
    ...{ surname: "Ejemplo", firstName: "Ana", taxId: "27000000014", file: "001", email: "" },
    ...{ startedOn: "01/12/2021", businessId: "shop" },
  };
  const stored = {
    ...{ name: "Ejemplo, Ana", taxId: "27-00000001-4", file: "001", email: null },
    ...{ startedOn: "2021-12-01", leftOn: null, businessId: "shop" },
  };

  it("RF-RS-09: surname and name are typed apart and kept as the receipt says them", () => {
    expect(employeeOf(typed, null)).toEqual(stored);
    expect(employeeDraftOf(stored)).toEqual({ ...typed, taxId: "27-00000001-4" });
    expect(employeeDraftOf({ ...stored, email: "empleado1@ejemplo.com" }).email).toBe(
      "empleado1@ejemplo.com",
    );
  });

  it("RF-RS-09 RF-RS-11: keeps the day they left; without a surname, or with a CUIL that is not one, there is nothing to save", () => {
    expect(employeeOf(typed, "2027-01-15")?.leftOn).toBe("2027-01-15");
    for (const change of [
      { surname: " " },
      { firstName: "" },
      { taxId: "27-00000001-5" },
      { email: "ana" },
    ]) {
      expect(employeeOf({ ...typed, ...change }, null)).toBeNull();
    }
  });

  it("RF-RS-09: is called by name and surname, and one word stays as it is", () => {
    expect([plainName("Ejemplo, Ana María"), plainName("Ejemplo")]).toEqual(["Ana María Ejemplo", "Ejemplo"]);
  });
});

it("RF-RS-07 RF-RS-30: a business may go without its trade name, never without its first month", () => {
  const typed = {
    legalName: "Comercio de Prueba S.R.L.",
    tradeName: " ",
    taxId: "30000000015",
    address: "Calle 1",
    paymentPlace: "",
    firstMonth: "10/2026",
  };
  const stored = {
    ...typed,
    tradeName: null,
    paymentPlace: null,
    taxId: "30-00000001-5",
    firstMonth: "2026-10",
  };
  expect(businessOf(typed)).toEqual(stored);
  expect(businessDraftOf(stored)).toEqual({
    ...stored,
    tradeName: "",
    paymentPlace: "",
    firstMonth: "10/2026",
  });
  // One loaded before it was asked.
  expect(businessDraftOf({ ...stored, firstMonth: null }).firstMonth).toBe("");
  expect(businessOf({ ...typed, firstMonth: "" })).toBeNull();
  expect(businessOf({ ...typed, taxId: "1" })).toBeNull();
});

it("RF-RS-63: a change may count from the first open month on, never before", () => {
  expect(monthsFrom("2026-12", 3)).toEqual(["2026-12", "2027-01", "2027-02"]);
  expect(monthWords("2027-01")).toBe("enero de 2027");
});

it("RF-RS-17: an amount below zero says so", () => {
  expect(formatCents(-150)).toBe("− $ 1,50");
});

describe("a new pay scale (RF-RS-21)", () => {
  const draft = scaleDraftOf(factoryScale);

  it("RF-RS-21: what was loaded is written back as it is", () => {
    expect(scaleOf(draft)).toEqual(factoryScale);
    expect(scaleProblems(draft)).toEqual([]);
    expect(draft.basics.split("\n")[1]).toContain("Vendedor B\t1.323.091\t");
  });

  it("RF-RS-21: the basic pays are pasted from a sheet, in any order with their names, or in the agreement's without them", () => {
    const lines = draft.basics.split("\n");
    expect(scaleOf({ ...draft, basics: lines.toReversed().join("\r\n") })).toEqual(factoryScale);
    const alone = lines.map((line) => line.replace(/^[^\t]+\t/, "").replaceAll("\t", "   ")).join("\n\n");
    expect(scaleOf({ ...draft, basics: alone })).toEqual(factoryScale);
  });

  it.each([
    [{ basics: draft.basics.split("\n").slice(1).join("\n") }, "basics", "Falta el básico de Vendedor A."],
    [{ basics: `Gerente\t1\n${draft.basics}` }, "basics", "«Gerente» no es una categoría del convenio."],
    [{ basics: "Vendedor A 1" }, "basics", "Faltan los básicos de 20 categorías."],
    [
      { raise: "80.000 60.000" },
      "raise",
      "Cada fila tiene que traer un importe por mes, los mismos meses en todas.",
    ],
    [
      { basics: draft.basics.replace(/\t[^\t\n]+$/, "") },
      "basics",
      "Cada fila tiene que traer un importe por mes, los mismos meses en todas.",
    ],
    [{ recovery: "20.000 veinte" }, "recovery", "Hay un importe que no se entiende: «veinte»."],
    [{ from: "13/2026" }, "from", "Ese mes no se entiende: escribilo 12/2026."],
    [{ name: "" }, "name", undefined],
    [{ windows: " " }, "windows", undefined],
  ])("RF-RS-21 RNF-30 RF-GE-14: %j is said under its box", (change, box, wrong) => {
    const typed = { ...draft, ...change };
    expect(scaleOf(typed)).toBeNull();
    expect(scaleProblems(typed).map(({ id, wrong }) => [id, wrong])).toEqual([[`scale-${box}`, wrong]]);
  });

  it("RF-RS-21: amounts keep their cents", () => {
    expect(amountsText([129_616_550, 100])).toBe("1.296.165,50\t1");
  });
});
