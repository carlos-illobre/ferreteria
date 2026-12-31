// RF-VE-16: how the measures written fit a product's. They are strict: one that contradicts the product's lowers it heavily, and only
// with all of them said by the product, in their order and without a doubt of which one each is, may it be chosen.
import { likenessRules } from "./likenessRules";
import { measureDoubt, type Taken } from "./measureDoubt";
import type { Measure } from "./readMeasures";

export interface MeasureFit {
  // 1: every one is there.
  factor: number;
  isSure: boolean;
  isContradicted: boolean;
  // Whether the product says others that nobody wrote.
  hasMore: boolean;
}

// A number alone is never how many come, what they weigh nor the leak of a breaker («tarugo 10», of a pack of 10), but «x 100»; and a weight or a volume is not
// a number alone («10 L», of a «Llave L 10»).
const bareNever = new Set<Measure["kind"]>(["count", "weight", "leak"]);
const sayNoBare = new Set<Measure["kind"]>(["count", "weight", "volume"]);
const isPack = ({ isTimes, isJoined }: Measure): boolean => isTimes && !isJoined;

const isNeverBare = (one: Measure, other: Measure): boolean => {
  if (one.kind === null) return bareNever.has(other.kind) && !(other.kind === "count" && isPack(one));
  return other.kind === null && sayNoBare.has(one.kind);
};

// Whether they speak of the same, so that another number is another product.
const mayBe = (one: Measure, other: Measure): boolean => {
  if (one.isBrand || other.isBrand || isNeverBare(one, other)) return false;
  return one.kind === other.kind || [one.kind, other.kind].includes(null);
};

const isSame = (one: Measure, other: Measure): boolean => {
  if (one.kind !== null && one.kind === other.kind) return one.value === other.value;
  return mayBe(one, other) && one.written === other.written;
};

interface Fit {
  // Written and not said by the product.
  missing: Measure[];
  taken: Taken[];
  // The places of the ones said by the product and not written.
  left: Set<number>;
  isInOrder: boolean;
}

// Of several, the first one after the last taken («8 x 50»: the 50 after the 8).
const placeOf = (same: readonly number[], last: number): number | undefined =>
  same.find((place) => place > last) ?? same[0];

const take = (written: readonly Measure[], product: readonly Measure[]): Fit => {
  const fit: Fit = { missing: [], taken: [], left: new Set(product.keys()), isInOrder: true };
  let last = -1;
  for (const one of written) {
    const same = [...fit.left].filter((place) => isSame(one, product[place] as Measure));
    const at = placeOf(same, last);
    if (at === undefined) {
      fit.missing.push(one);
      continue;
    }
    // «50 x 8» may be «8 x 50» written the other way: it is only shown.
    fit.isInOrder &&= !one.isJoined || at > last;
    fit.left.delete(at);
    fit.taken.push({ one, at });
    last = at;
  }
  return fit;
};

export const measureFit = (written: readonly Measure[], product: readonly Measure[]): MeasureFit => {
  const { missing, taken, left, isInOrder } = take(written, product);
  const others = [...left].map((place) => product[place] as Measure);
  const contradicted = missing.filter((one) => others.some((other) => mayBe(one, other))).length;
  const factor =
    likenessRules.contradicted ** contradicted * likenessRules.unsaid ** (missing.length - contradicted);
  const isClear = isInOrder && !taken.some((one) => measureDoubt(one, product, left));
  return {
    ...{ factor, isContradicted: contradicted > 0, hasMore: left.size > 0 },
    isSure: isClear && missing.length === 0,
  };
};
