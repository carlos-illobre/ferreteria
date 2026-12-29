// RF-RS-04 RF-RS-13: what is asked of a month: what may have happened to this person in it, and the amounts nobody works out here.
import { writtenAmounts } from "./factProblems";
import type { MonthFacts, MonthNews } from "./monthTypes";
import type { MonthAmounts } from "./settleMonth";

const order = [
  ...(["absences", "extraMinutes50", "extraMinutes100", "minutesAboveDay"] as const),
  ...(["holidays", "holidaysOff"] as const),
];

// Only what moves the pay: hours over the ones agreed, of somebody part time; a holiday at home, if the accountant says it is paid
// apart.
export const askedNews = ({ concepts, employment }: MonthFacts): (keyof MonthNews)[] => {
  const used = new Set(concepts.flatMap(({ form }) => (form.type === "units" ? [form.units] : [])));
  const isPartTime = employment.hours < employment.fullWeek;
  const paid = order.filter((id) => used.has(id) && (id !== "minutesAboveDay" || isPartTime));
  // Their pay is written by the accountant, so no line counts them.
  return [...paid, "vacationDays"];
};

// The amounts written for a line that is no longer in the month: they only can be taken off.
export const strayAmounts = ({ concepts }: MonthFacts, amounts: MonthAmounts): (keyof MonthAmounts)[] => {
  const placed = new Set(concepts.map(({ id }) => id));
  return writtenAmounts.filter((id) => (amounts[id] ?? 0) > 0 && !placed.has(id));
};

export const askedAmounts = (
  { concepts }: MonthFacts,
  { amounts, missing }: { amounts: MonthAmounts; missing: readonly string[] },
): (keyof MonthAmounts)[] => {
  // One written for a line they no longer have is asked again, to take it off.
  const paid = writtenAmounts.filter((id) => concepts.some((one) => one.id === id) || (amounts[id] ?? 0) > 0);
  const hasTax = missing.includes("incomeTax") || amounts.incomeTax !== undefined;
  return [...paid, ...(hasTax ? (["incomeTax"] as const) : [])];
};
