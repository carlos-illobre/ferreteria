// RF-VE-16: how the measures written fit a product's. They are strict: one that contradicts the product's lowers it heavily, and only
// with all of them said by the product, and in their order, may it be chosen.
import { likenessRules } from "./likenessRules";
import type { Measure } from "./readMeasures";

export interface MeasureFit {
  // 1: every one is there.
  factor: number;
  isSure: boolean;
  // Whether the product says others that nobody wrote.
  hasMore: boolean;
}

const mayBe = (one: Measure, other: Measure): boolean =>
  one.kind === null || other.kind === null || one.kind === other.kind;

const isSame = (one: Measure, other: Measure): boolean =>
  one.kind === null || other.kind === null
    ? one.written === other.written
    : one.kind === other.kind && one.value === other.value;

interface Taken {
  // Written and not said by the product.
  missing: Measure[];
  // Said by the product and not written.
  left: Measure[];
  isInOrder: boolean;
}

// Which of the ones left is it: of several, the first one after the last taken («8 x 50»: the 50 after the 8).
const placeOf = (one: Measure, left: ReadonlyMap<number, Measure>, last: number): number | undefined => {
  const same = [...left].filter(([, other]) => isSame(one, other)).map(([place]) => place);
  return same.find((place) => place > last) ?? same[0];
};

const take = (written: readonly Measure[], product: readonly Measure[]): Taken => {
  const left = new Map(product.entries());
  const missing: Measure[] = [];
  let [last, isInOrder] = [-1, true];
  for (const one of written) {
    const at = placeOf(one, left, last);
    if (at === undefined) {
      missing.push(one);
      continue;
    }
    // «50 x 8» may be «8 x 50» written the other way: it is only shown.
    if (one.isJoined && at < last) isInOrder = false;
    left.delete(at);
    last = at;
  }
  return { missing, left: [...left.values()], isInOrder };
};

export const measureFit = (written: readonly Measure[], product: readonly Measure[]): MeasureFit => {
  const { missing, left, isInOrder } = take(written, product);
  const factor = missing.reduce(
    (now, one) =>
      now * (left.some((other) => mayBe(one, other)) ? likenessRules.contradicted : likenessRules.unsaid),
    1,
  );
  return { factor, isSure: missing.length === 0 && isInOrder, hasMore: left.length > 0 };
};
