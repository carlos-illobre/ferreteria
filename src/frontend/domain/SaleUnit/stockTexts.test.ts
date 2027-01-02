// RF-VE-18: what each answer leaves, in words.
import { expect, it } from "vitest";
import { stockTexts } from "./stockTexts";

const kilos = { unit: "kg" as const, isCounted: true };
const all = { ...kilos, stock: 4, minStock: 1 };

it("RF-VE-18: the stock, the minimum, or both", () => {
  expect(stockTexts.corrected(all, { ...all, stock: 100, minStock: 25 })).toBe(
    "Estaba mal cargado: 4 kg → 100 kg, mínimo 1 kg → 25 kg",
  );
  expect(stockTexts.kept(all)).toBe(
    "Ahora trae otra cantidad: el stock queda en 4 kg y el mínimo queda en 1 kg",
  );
  const counted = { ...kilos, stock: 4 };
  expect(stockTexts.corrected(counted, { ...counted, stock: 100 })).toBe("Estaba mal cargado: 4 kg → 100 kg");
  expect(stockTexts.kept(counted)).toBe("Ahora trae otra cantidad: el stock queda en 4 kg");
  const onlyMin = { ...kilos, isCounted: false, stock: null, minStock: 1 };
  expect(stockTexts.corrected(onlyMin, { ...onlyMin, minStock: 25 })).toBe(
    "Estaba mal cargado: mínimo 1 kg → 25 kg",
  );
  expect(stockTexts.kept(onlyMin)).toBe("Ahora trae otra cantidad: el mínimo queda en 1 kg");
});

it("nothing to ask of what was never counted nor has a minimum, nor of none", () => {
  expect(stockTexts.hasSome(all)).toBe(true);
  expect(stockTexts.hasSome({ ...kilos, stock: null })).toBe(false);
  expect(stockTexts.hasSome({ ...kilos, stock: 0 })).toBe(false);
  expect(stockTexts.hasSome({ ...kilos, isCounted: false, stock: 4 })).toBe(false);
});
