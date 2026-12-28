// ADR-0061 §2: the ways a line is worked out, each as the share it takes: base × part ÷ whole.
import { daysWorked } from "./daysWorked";
import { fullYears } from "./fullYears";
import type { Form, Measure, MonthFacts, ValueId } from "./monthTypes";

export interface Share {
  part: number;
  whole: number;
}

type FormOf<T extends Form["type"]> = Extract<Form, { type: T }>;
type ShareOf<T extends Form["type"]> = (
  form: FormOf<T>,
  facts: MonthFacts,
  asked: { value: number; measure: Measure },
) => Share;

const wholeMonth = 30;
const hundredPercent = 10_000;

const shares: { [T in Form["type"]]: ShareOf<T> } = {
  monthly: (_, { month, employment }, { measure }) => {
    const { hours, fullWeek } = employment;
    const paidHours = measure === "fullTime" ? fullWeek : hours;
    const days = measure === "paid" ? daysWorked(month, employment) : wholeMonth;
    return { part: paidHours * days, whole: fullWeek * wholeMonth };
  },
  years: (_, { month, employment }, { value }) => ({
    part: value * fullYears(employment.seniorityFrom, month),
    whole: hundredPercent,
  }),
  units: (form, { news }, { value }) => ({
    part: news[form.units] * form.part,
    whole: form.whole * value,
  }),
  part: (form) => ({ part: 1, whole: form.whole }),
};

export const valueIdOf = (form: Form): ValueId | null => {
  if (form.type === "part") return null;
  if (form.type === "monthly") return form.value;
  return form.type === "units" ? form.divisor : form.rate;
};

export const shareFor = <T extends Form["type"]>(
  form: FormOf<T>,
  facts: MonthFacts,
  asked: { value: number; measure: Measure },
): Share => (shares[form.type as T] as ShareOf<T>)(form, facts, asked);
