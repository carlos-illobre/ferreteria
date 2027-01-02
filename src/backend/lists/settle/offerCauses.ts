// RF-LP-16 RF-LP-21 ADR-0067 §8: an offer against what there is to compare it with: the price of the list, the offer the product had, and the product
// that its own row says.
import { importRules } from "../importRules";
import type { CellPlace } from "../parsedList";
import type { Product } from "./causeTypes";
import { datumText } from "./datumText";
import { nameKey } from "./nameWords";
import { raise, unsettled } from "./raise";
import type { SeenCell } from "../seen/seenBook";
import type { Settling } from "./settling";

type Offered = Product & { offerPriceE4: number };
type Doubts = (settling: Settling, product: Offered) => boolean;

const isDear: Doubts = (_, { offerPriceE4, listPriceE4 }) => offerPriceE4 >= listPriceE4;

const isCheap: Doubts = (_, { offerPriceE4, listPriceE4 }) =>
  offerPriceE4 < listPriceE4 * importRules.leastOffer;

const isFar: Doubts = ({ before }, { code, offerPriceE4 }) => {
  const then = before.get(code)?.offerE4;
  if (!then) return false;
  const ratio = offerPriceE4 / then;
  return ratio > 1 + importRules.usualChange || ratio < 1 / (1 + importRules.usualChange);
};

const isOver: Doubts = ({ listDay }, { offerUntilDay }) =>
  listDay !== null && offerUntilDay !== null && offerUntilDay < listDay;

const offerRow = ({ sheet, place }: Product): CellPlace | undefined =>
  place?.offer?.cells.find(({ tab, row }) => tab !== sheet || row !== place.row);

// In a table of offers, the name beside it is another product's.
const isOthers = (settling: Settling): Doubts => {
  const names = new Map([...settling.products.values()].map(({ code, name }) => [nameKey(name), code]));
  return ({ seen }, product) => {
    const place = offerRow(product);
    if (!place) return false;
    // An offer nobody sees was asked about already.
    const texts = (seen.rowAt(place.tab, place.row) as SeenCell[]).filter(({ isNumber }) => !isNumber);
    const owners = texts.flatMap(({ text }) => names.get(nameKey(text)) ?? []);
    return owners.length > 0 && !owners.includes(product.code);
  };
};

const offeredOf = (settling: Settling): Offered[] =>
  unsettled(settling, "offer").filter((one): one is Offered => one.offerPriceE4 !== null);

export const offerCauses = (settling: Settling): void => {
  const doubts: [string, string, Doubts][] = [
    ["other", "En la fila de la oferta figura otro producto.", isOthers(settling)],
    ["dear", "La oferta no es más barata que el precio de la lista.", isDear],
    ["cheap", "La oferta es menos de la mitad del precio de la lista.", isCheap],
    ["far", "La oferta cambió mucho más de lo usual.", isFar],
    ["over", "La oferta ya había terminado cuando salió la lista.", isOver],
  ];
  for (const [key, reason, isDoubted] of doubts)
    raise(settling, {
      ...{ key: `offer ${key}`, kind: "jump", datum: "offer", reason },
      products: offeredOf(settling).filter((product) => isDoubted(settling, product)),
      shown: (product) => ({ first: datumText("offer", product) }),
    });
};
