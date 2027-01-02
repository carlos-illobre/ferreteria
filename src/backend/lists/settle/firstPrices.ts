// RF-LP-21 ADR-0067 §8: the prices of a first list, and of the products that are new in any other: there is no price of before, so each one is compared with
// what its file and the other suppliers say.
import type { Product } from "./causeTypes";
import { outOfOthers } from "./outOfLine";
import { outOfProportion } from "./outOfProportion";
import { raise, unsettled } from "./raise";
import type { Settling } from "./settling";

export const firstPriceCauses = (settling: Settling): void => {
  const priced = (): Product[] => unsettled(settling, "price").filter(({ place }) => place?.price);
  const isNew = ({ code }: Product): boolean => !settling.before.has(code);
  const shared = { kind: "odd", datum: "price" } as const;
  raise(settling, {
    ...{ ...shared, key: "proportion", products: outOfProportion(settling, priced()).filter(isNew) },
    reason: "El precio no guarda con los otros importes de su fila la relación que guardan los demás.",
  });
  for (const { supplier, products } of outOfOthers(settling, priced().filter(isNew)))
    raise(settling, {
      ...{ ...shared, key: `others ${supplier}`, products },
      reason: `${supplier} vende el mismo producto a un precio muy distinto.`,
    });
};
