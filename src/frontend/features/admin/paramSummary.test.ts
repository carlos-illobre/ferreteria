// CU-02 RF-CF-02: what a folded section says of its values.
// @vitest-environment happy-dom
import { h, render } from "preact";
import { beforeEach, describe, expect, it } from "vitest";
import { paramGroupsHere as paramGroups } from "./shownParamGroups";
import { hiddenText } from "@lib/privacy/hiddenText";
import { textNodes } from "@lib/privacy/textNodes";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { ParamId, ParamValues } from "@shared/admin/types";
import { createAdmin, type Admin } from "./createAdmin";
import { SummaryPieces } from "./components/SummaryPieces";
import { summaryOf, type SummaryPiece } from "./paramSummary";

const values = Object.fromEntries(
  Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
) as ParamValues;

let store: Admin;
beforeEach(() => {
  store = createAdmin({ values, categories: ["Alquiler", "Sueldos", "Otros"] });
});

const type = (texts: Partial<Record<ParamId, string>>): void => {
  store.typed.value = { ...store.typed.value, ...texts };
};
const pieces = (section: string): SummaryPiece[] =>
  summaryOf(
    store,
    paramGroups.filter(({ id }) => id === section).flatMap(({ blocks }) => blocks),
  );
const piece = (section: string, id: string): SummaryPiece | undefined =>
  pieces(section).find((one) => one.id === id);
const said = (section: string): string[] =>
  pieces(section).map(({ label, value }) => `${label} ${value}`.trim());

describe("paramSummary", () => {
  it("CU-02: every value of the initial ones, in words", () => {
    expect(said("prices")).toEqual([
      "Ganancia 300, 200, 100, 50 y 25 %",
      "IVA 21 %",
      "Redondeo $ 1.000",
      "Aviso de precio manual 30 %",
    ]);
    expect(said("sales").slice(0, 3)).toEqual([
      "Sin recargos",
      "Se vende de a 0,5 m, 0,1 kg y 0,5 l",
      "Ventas en papel hasta 7 días",
    ]);
    expect(said("alerts")).toEqual([
      "Suba de costo 15 %",
      "Venta bajo el costo 0 %",
      "Filas sin leer 5 %",
      "Precio simbólico debajo de $ 1",
      "Errores revisados 1 año",
    ]);
    expect(said("exp")).toEqual(["Alquiler, Sueldos y Otros"]);
  });

  it("RF-CF-04: every parameter has its words", () => {
    for (const { id } of paramGroups) expect(said(id).join(" "), id).not.toContain("undefined");
  });

  it("RF-PR-12: with the eye closed, none of the markups can be read", () => {
    const [markups] = pieces("prices");
    document.body.innerHTML = "";
    render(h(SummaryPieces, { pieces: markups ? [markups] : [] }), document.body);
    expect(document.body.textContent).toBe("Ganancia 300, 200, 100, 50 y 25 %");
    textNodes(document.body).forEach(hiddenText.mask);
    expect(document.body.textContent).toMatch(/^Ganancia \D+$/);
  });

  it("RF-PR-11: only the methods that change the price, and whether one is a discount", () => {
    type({ pay4: "10" });
    expect(said("sales")[0]).toBe("Recargo Crédito 10 %");
    type({ pay0: "-5" });
    expect(said("sales")[0]).toBe("Recargo o descuento Efectivo -5 % y Crédito 10 %");
  });

  it("CU-02: one of something is said in singular", () => {
    type({ late: "1", diagramVersions: "1", countDiff: "1" });
    expect(piece("buy", "late")?.value).toBe("1 día");
    expect(piece("processes", "diagramVersions")?.value).toBe("1 versión");
    expect(piece("stock", "countDiff")?.value).toBe("1 un.");
  });

  it("RF-CF-02: what is typed and not saved shows, marked; what is not valid too, also with nothing typed", () => {
    expect(piece("prices", "round")?.state).toBe("same");
    type({ round: "500", pcts0: "-5", manualTh: "" });
    expect(piece("prices", "round")).toMatchObject({ value: "$ 500", state: "changed" });
    expect(piece("prices", "pcts")).toMatchObject({ value: "-5, 200, 100, 50 y 25 %", state: "invalid" });
    expect(piece("prices", "manualTh")).toMatchObject({ value: "vacío", state: "invalid" });
    type({ pcts0: "", pay1: "" });
    expect(piece("prices", "pcts")?.value).toBe("vacío, 200, 100, 50 y 25 %");
    expect(piece("sales", "pay")).toMatchObject({ value: "Mercado Pago vacío", state: "invalid" });
  });
});
