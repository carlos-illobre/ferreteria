// RF-VE-18 RNF-08: what a product is sold by, saved and then shown, never before: a sale charged meanwhile goes in the unit the server
// knows. «Deshacer» saves the one before.
import { batch } from "@preact/signals";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { saleUnitNames } from "@shared/sell/saleUnitNames";
import type { Product } from "@shared/sell/types";
import { type ChosenUnit, unitPatch } from "@shared/sell/unitPatch";
import { deviceRows } from "../DeviceCatalog/deviceCatalog";
import { saveSaleUnit } from "./productEditsApi";
import { saveProductChange } from "./saveProductChange";

export interface ChangeSaleUnit {
  product: Product;
  to: ChosenUnit;
  // On screen, once saved; isBack: what «Deshacer» brings.
  show: (now: ChosenUnit, isBack: boolean) => void;
}

// The next screen («Agregar a la venta») does not wait for the catalog.
const onDevice = (productId: string, now: ChosenUnit): void => {
  deviceRows.value = deviceRows.value.map((row) =>
    row.id === productId ? { ...row, ...unitPatch(row, now) } : row,
  );
};

const what = "la unidad en que se vende";

export const changeSaleUnit = ({ product, to, show }: ChangeSaleUnit): Promise<void> => {
  const { isCorrection } = to;
  const before: ChosenUnit = {
    ...{ unit: product.unit, content: product.content ?? null },
    ...(isCorrection === undefined ? {} : { isCorrection }),
  };
  const save = (unit: ChosenUnit, done: () => void): Promise<void> =>
    saveProductChange(what, async () => {
      await saveSaleUnit(product.id, unit);
      // All at once: what follows the catalog (the sale in progress) never sees one without the other.
      batch(() => {
        onDevice(product.id, unit);
        done();
      });
    });
  return save(to, () => {
    show(to, false);
    showToast({
      text: `«${product.name}» se vende por ${saleUnitNames(to.unit).one}`,
      isOk: true,
      onUndo: () => void save(before, () => show(before, true)),
    });
  });
};
