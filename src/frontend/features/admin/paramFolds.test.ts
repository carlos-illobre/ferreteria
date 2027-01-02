// CU-02 RF-GE-14: which sections of Parámetros are open.
import { describe, expect, it } from "vitest";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { ParamValues } from "@shared/admin/types";
import { initialShopHours } from "@shared/shopHours/shopHours";
import { createAdmin, type Admin } from "./createAdmin";
import { createParamFolds } from "./paramFolds";

const values = Object.fromEntries(
  Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
) as ParamValues;
const newStore = (): Admin =>
  createAdmin({ values, shopHours: initialShopHours, publicData: { contactEmail: "consultas@ejemplo.com" } });

describe("paramFolds", () => {
  it("CU-02: all start folded; each one opens and folds by itself", () => {
    const folds = createParamFolds(newStore(), "");
    expect(["prices", "sales", "public"].some(folds.isOpen)).toBe(false);
    folds.toggle("prices", true);
    folds.toggle("sales", true);
    folds.toggle("prices", false);
    expect(["prices", "sales"].map(folds.isOpen)).toEqual([false, true]);
  });

  it("CU-15: a link opens its section", () => {
    const folds = createParamFolds(newStore(), "?section=exp");
    expect(["exp", "prices"].map(folds.isOpen)).toEqual([true, false]);
  });

  it("CU-02: what the search finds is open, and folding it there is not remembered", () => {
    const folds = createParamFolds(newStore(), "");
    folds.toggle("sales", true);
    folds.search("recargo");
    expect(folds.isOpen("prices")).toBe(true);
    folds.toggle("sales", false);
    folds.toggle("prices", true);
    folds.search(" ");
    expect(["prices", "sales"].map(folds.isOpen)).toEqual([false, true]);
  });

  it("RF-GE-14: something not valid opens its section, without the search, and says its box", () => {
    const store = newStore();
    const folds = createParamFolds(store, "");
    expect(folds.openWrong()).toBeNull();
    store.typedPublic.value = { contactEmail: "consultas" };
    expect(folds.openWrong()).toBe("public-contactEmail");
    expect(folds.isOpen("public")).toBe(true);
    // RF-CF-04: a day that closes before it opens.
    store.typedHours.value = initialShopHours.map((day, at) =>
      at === 2 ? { opens: 600, closes: 540 } : day,
    );
    expect(folds.openWrong()).toBe("day-2");
    expect(folds.isOpen("hours")).toBe(true);
    store.typed.value = { ...store.typed.value, late: "-4" };
    folds.search("recargo");
    expect(folds.openWrong()).toBe("param-late");
    expect(folds.query.value).toBe("");
    expect(["buy", "sales"].map(folds.isOpen)).toEqual([true, false]);
  });
});
