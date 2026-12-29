// RF-RS-04 RF-RS-22: a base held between its least and its greatest. ANSES renews both every month and they only
// matter near them, so one of an earlier month will do while the base is far from it; close to it, it is missing.
import type { DatedValue, Month, ValueId } from "./monthTypes";
import { valueAt } from "./valueAt";

export interface Limit {
  id: ValueId;
  values: readonly DatedValue[] | undefined;
}
export interface Limits {
  floor?: Limit | undefined;
  cap?: Limit | undefined;
}
export interface HeldBase {
  base: number;
  // The limit that has to be loaded before trusting the base.
  missing: ValueId | null;
  // Close to a limit known for the month: it matters.
  isNear: boolean;
}

type Side = "floor" | "cap";
const sides: Record<
  Side,
  { hold: (limit: number, base: number) => number; isFar: (limit: number, base: number) => boolean }
> = {
  floor: { hold: Math.max, isFar: (least, base) => base * 10 > least * 11 },
  cap: { hold: Math.min, isFar: (greatest, base) => base * 10 < greatest * 9 },
};

// The limit of the month, or the newest before it.
const newestBy = (values: readonly DatedValue[], month: Month): DatedValue | null =>
  valueAt(
    values.map((value) => ({ ...value, until: null })),
    month,
  );

const holdBy = (
  side: Side,
  { id, values = [] }: Limit,
  { base, month }: { base: number; month: Month },
): HeldBase => {
  const current = valueAt(values, month);
  const { hold, isFar } = sides[side];
  if (current) return { base: hold(current.value, base), missing: null, isNear: !isFar(current.value, base) };
  const old = newestBy(values, month);
  return { base, missing: old && isFar(old.value, base) ? null : id, isNear: false };
};

export const heldBase = (base: number, month: Month, limits: Limits): HeldBase => {
  // Nothing paid is not lifted to the least.
  if (base === 0) return { base, missing: null, isNear: false };
  const given = (["floor", "cap"] as const).flatMap((side) =>
    limits[side] ? [[side, limits[side]] as const] : [],
  );
  return given.reduce<HeldBase>(
    (held, [side, limit]) => {
      if (held.missing) return held;
      const next = holdBy(side, limit, { base: held.base, month });
      return { ...next, isNear: held.isNear || next.isNear };
    },
    { base, missing: null, isNear: false },
  );
};
