// ADR-0061 §2: the ways a line is worked out, each as the share it takes (base × part ÷ whole) and the values it reads.
import { daysWorked } from "./daysWorked";
import { fullYears } from "./fullYears";
import type { Form, Measure, MonthFacts, ValueId } from "./monthTypes";

export interface Share {
  part: number;
  whole: number;
}

type FormOf<T extends Form["type"]> = Extract<Form, { type: T }>;
interface Asked {
  value: number;
  measure: Measure;
}
interface Way<T extends Form["type"]> {
  // The values it cannot do without; the first one is what the share reads.
  needs: (form: FormOf<T>) => readonly ValueId[];
  share: (form: FormOf<T>, facts: MonthFacts, asked: Asked) => Share;
}

// What is paid this month, with everything in it.
export const asPaid: Measure = { isFullTime: false, isWholeMonth: false, isScale: false };

const wholeMonth = 30;
const hundredPercent = 10_000;

// The part of a full week and of a month that is paid. Counted in half-hours, so 37,5 hours are a whole number.
export const timeShare = ({ month, employment, partialMonth }: MonthFacts, measure: Measure): Share => {
  const { hours, fullWeek } = employment;
  const days = measure.isWholeMonth ? wholeMonth : daysWorked(month, employment, partialMonth);
  return { part: 2 * (measure.isFullTime ? fullWeek : hours) * days, whole: 2 * fullWeek * wholeMonth };
};

const given = (...ids: (ValueId | undefined)[]): ValueId[] => ids.filter((id) => id !== undefined);

const ways: { [T in Form["type"]]: Way<T> } = {
  monthly: {
    needs: ({ value }) => [value],
    share: (_, facts, { measure }) => timeShare(facts, measure),
  },
  flat: { needs: ({ value }) => [value], share: () => ({ part: 1, whole: 1 }) },
  percent: {
    needs: ({ rate, plus, rules }) => given(rate, plus, rules?.cut?.byTime, rules?.cut?.asIs),
    share: (_, __, { value }) => ({ part: value, whole: hundredPercent }),
  },
  years: {
    needs: ({ rate }) => [rate],
    share: (_, { month, employment }, { value }) => ({
      part: value * fullYears(employment.seniorityFrom, month),
      whole: hundredPercent,
    }),
  },
  units: {
    needs: ({ divisor }) => [divisor],
    share: (form, { news }, { value }) => ({
      part: news[form.units] * form.part,
      whole: form.whole * value,
    }),
  },
  part: { needs: () => [], share: ({ whole }) => ({ part: 1, whole }) },
};

const wayOf = <T extends Form["type"]>(form: FormOf<T>): Way<T> => ways[form.type as T] as Way<T>;

export const valuesNeeded = (form: Form): readonly ValueId[] => wayOf(form).needs(form);
export const shareFor = (form: Form, facts: MonthFacts, asked: Asked): Share =>
  wayOf(form).share(form, facts, asked);
