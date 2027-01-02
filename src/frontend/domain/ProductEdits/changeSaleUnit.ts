// RF-VE-18 RNF-08: what a product is sold by, saved and then shown, never before: a sale charged meanwhile goes in the unit the server
// knows. «Deshacer» saves the one before.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { saleUnitNames } from "@shared/sell/saleUnitNames";
import type { Product } from "@shared/sell/types";
import type { ChosenUnit } from "@shared/sell/unitPatch";
import { saveSaleUnit } from "./productEditsApi";
import { saveProductChange } from "./saveProductChange";

export interface ChangeSaleUnit {
  product: Product;
  to: ChosenUnit;
  // On screen, once saved; isBack: what «Deshacer» brings.
  show: (now: ChosenUnit, isBack: boolean) => void;
}

const what = "la unidad en que se vende";

export const changeSaleUnit = ({ product, to, show }: ChangeSaleUnit): Promise<void> => {
  const before: ChosenUnit = { unit: product.unit, content: product.content ?? null };
  const save = (unit: ChosenUnit, done: () => void): Promise<void> =>
    saveProductChange(what, async () => {
      await saveSaleUnit(product.id, unit);
      done();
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
