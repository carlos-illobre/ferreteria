// RF-RS-20 to RF-RS-22: a pay scale of the agreement: every month it has, every category and the sums. It is loaded and
// confirmed whole. The one that comes with the application is a proposal like any other.
import * as v from "valibot";
import { centsSchema, monthSchema, someCentsSchema } from "./amountSchemas";
import { categories, fixedSums, scaleMonths, scaleSource } from "./commerceScale";
import { taskValues } from "./commerceTasks";
import type { DatedValue, Month, Values } from "./monthTypes";

const mostMonths = 24;
const text = (most: number) => v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(most));
const months = (cents: typeof centsSchema) => v.pipe(v.array(cents), v.minLength(1), v.maxLength(mostMonths));

const shape = v.strictObject({
  // «Acuerdo del 27/10/2026».
  name: text(80),
  source: text(300),
  // The first month; the amounts are one for each month from it on.
  from: monthSchema,
  basics: v.strictObject(Object.fromEntries(categories.map(({ id }) => [id, months(someCentsSchema)]))),
  raise: months(centsSchema),
  recovery: months(centsSchema),
  windows: months(centsSchema),
});
export type ScaleContent = v.InferOutput<typeof shape>;

export const scaleSchema = v.pipe(
  shape,
  v.check(({ basics, raise, recovery, windows }) =>
    [...Object.values(basics), recovery, windows].every(({ length }) => length === raise.length),
  ),
);

const amountsOf = (values: readonly DatedValue[] = []): number[] => values.map(({ value }) => value);

export const factoryScale: ScaleContent = {
  ...{ name: "Acuerdo del 27/10/2026", source: scaleSource, from: String(scaleMonths[0]) },
  basics: Object.fromEntries(categories.map(({ id, basic }) => [id, amountsOf(basic)])),
  ...{ raise: amountsOf(fixedSums.raise), recovery: amountsOf(fixedSums.recovery) },
  windows: amountsOf(taskValues.windows),
};

const monthAfter = (month: Month, more: number): Month => {
  const count = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + more;
  return `${Math.floor(count / 12)}-${String((count % 12) + 1).padStart(2, "0")}`;
};

export const hasMonth = ({ from, raise }: ScaleContent, month: Month): boolean =>
  from <= month && month <= monthAfter(from, raise.length - 1);

const dated = ({ from, source }: ScaleContent, amounts: readonly number[] = []): DatedValue[] =>
  amounts.map((value, step) => {
    const month = monthAfter(from, step);
    return { from: month, until: month, value, source };
  });

// The scale as the values the sums read, for one category; INACAP's share goes on the lowest basic pay.
export const scaleValues = (scale: ScaleContent, category: string, trainingRate: number): Values => {
  const { basics, raise, recovery, windows } = scale;
  const training = basics.servicesA?.map((cents) => Math.round((cents * trainingRate) / 10_000));
  return {
    ...{ basic: dated(scale, basics[category]), raise: dated(scale, raise) },
    ...{ recovery: dated(scale, recovery), windows: dated(scale, windows) },
    training: dated(scale, training),
  };
};
