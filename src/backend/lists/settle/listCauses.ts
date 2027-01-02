// RF-LP-20 RF-LP-21 ADR-0067 §8: the doubts over the whole new list against the one in force: whether its prices include VAT, the
// products that are gone and the ones that went down together.
import { importRules } from "../importRules";
import type { CauseCase } from "./causeTypes";
import type { InForceProduct } from "./inForce";
import { askWhole } from "./leftCauses";
import { caseOf, groupBy, rulingOf, type Settling } from "./settling";

type Placed = InForceProduct & { sheet: string; row: number };
const isPlaced = (one: InForceProduct): one is Placed => one.sheet !== null && one.row !== null;
const orderOf = (one: Placed, other: Placed): number =>
  one.sheet.localeCompare(other.sheet) || one.row - other.row;

type IsGone = (product: InForceProduct) => boolean;

const hasRun = (products: InForceProduct[], isGone: IsGone): boolean => {
  const ordered = products.filter(isPlaced).sort(orderOf);
  let run = 0;
  return ordered.some((one) => {
    run = isGone(one) ? run + 1 : 0;
    return run >= importRules.fewestGone;
  });
};

// Whether a whole stretch of the list before, or a whole brand, is missing.
const isStretch = (products: InForceProduct[], isGone: IsGone): boolean => {
  const brands = [...groupBy(products, ({ brand }) => brand ?? "").values()];
  const isBrand = brands.some((one) => one.length >= importRules.fewestInRun && one.every(isGone));
  return isBrand || hasRun(products, isGone);
};

export const goneProducts = ({ before, products, kept, waiting }: Settling): InForceProduct[] =>
  [...before.values()].filter(({ code }) => !products.has(code) && !kept.has(code) && !waiting.has(code));

const isAnswered = (settling: Settling, key: string): boolean => rulingOf(settling, key) !== undefined;

const goneCause = (settling: Settling): void => {
  const gone = goneProducts(settling);
  const codes = new Set(gone.map(({ code }) => code));
  const all = [...settling.before.values()];
  const isMuch = all.length >= importRules.fewest && gone.length > all.length * (1 - importRules.keptShare);
  const isAsked = isMuch || isStretch(all, ({ code }) => codes.has(code));
  if (isAnswered(settling, "gone") || !isAsked) return;
  askWhole(settling, {
    kind: "gone",
    reason: `Faltan ${gone.length} de los ${all.length} productos de la lista vigente.`,
    cases: gone.map(({ code, name, sheet, priceE4 }) => ({
      ...{ tab: sheet ?? "", row: null, rowKey: code, code, name, beforeE4: priceE4, nowE4: null },
    })),
  });
};

interface Moved {
  one: CauseCase;
  ratio: number;
}

const movedOf = (settling: Settling): Moved[] =>
  [...settling.products.values()].flatMap((product) => {
    const one = caseOf(settling, product);
    const beforeE4 = one.beforeE4 ?? 0;
    if (beforeE4 <= 0 || beforeE4 === product.listPriceE4) return [];
    return [{ one, ratio: product.listPriceE4 / beforeE4 }];
  });

const downCause = (settling: Settling, moved: Moved[]): void => {
  const down = moved.filter(({ ratio }) => ratio < 1);
  if (isAnswered(settling, "down") || moved.length < importRules.fewest) return;
  if (down.length <= moved.length * importRules.downShare) return;
  askWhole(settling, {
    kind: "down",
    reason: `Bajan ${down.length} de los ${moved.length} precios que cambian.`,
    cases: down.map(({ one }) => one),
  });
};

const vatSteps = [1.105, 1.21, 1.27].flatMap((step) => [step, 1 / step]);

// Nearly every price moved by what a VAT rate adds: they may include it now, or not any more.
const isVatStep = (moved: Moved[]): boolean =>
  moved.length >= importRules.fewest &&
  vatSteps.some(
    (step) =>
      moved.filter(({ ratio }) => Math.abs(ratio / step - 1) < 0.001).length >=
      moved.length * importRules.keptShare,
  );

// isWithVat as the sheet says it, by each reading (null: it does not): they differ, or it is not the one of the list in force.
const isOtherVat = ({ inForce }: Settling, said: (boolean | null)[]): boolean => {
  const known = [...said, ...(inForce ? [inForce.isWithVat] : [])].filter((one) => one !== null);
  const isOnlySecond = said[0] === null && said.some((one) => one !== null);
  return isOnlySecond || new Set(known).size > 1;
};

const vatCause = (settling: Settling, moved: Moved[], said: (boolean | null)[]): void => {
  const isStep = isVatStep(moved);
  const isDoubted = isStep || isOtherVat(settling, said);
  if (isAnswered(settling, "vat") || !isDoubted) return;
  askWhole(settling, {
    kind: "vat",
    reason: isStep
      ? "Casi todos los precios cambian en lo que suma o resta el IVA."
      : "No es seguro si los precios de esta lista incluyen IVA.",
    cases: moved.map(({ one }) => one),
    titles: ["IVA"],
  });
};

export const listCauses = (settling: Settling, said: (boolean | null)[]): void => {
  const moved = movedOf(settling);
  vatCause(settling, moved, said);
  downCause(settling, moved);
  goneCause(settling);
};
