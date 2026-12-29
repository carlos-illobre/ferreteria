// RF-RS-57 RF-RS-60 to RF-RS-62 ADR-0061 §3: a month's facts from what is stored, and what still stops its approval. The draft is
// worked out with what is only proposed; nothing is approved while anything is pending.
import { agreedExtra, type AgreedExtra, type AgreedPay } from "./agreedExtra";
import type { AgreedPart } from "./agreedPart";
import type { AgreedKind } from "./commerceConcepts";
import { onceConcepts } from "./commerceOnce";
import type { Employment, Month, MonthFacts, MonthNews, Values } from "./monthTypes";
import { type PendingDatum, pendingIn } from "./pendingData";
import { readerFor, type SettingReader } from "./settingReader";
import type { PayrollRecord } from "./settledRows";
import { choicesFrom, conceptsFrom, valuesFrom } from "./settledValues";

// The amounts asked every month, in cents: only these, so no other value gets in through them.
const taskIds = ["cashShortage", "driving"] as const;
const amountIds = [...taskIds, "bonus", "vacation", "finalPay", "finalPayFree", "incomeTax"] as const;
export type MonthAmounts = Partial<Record<(typeof amountIds)[number], number>>;

export interface AskedMonth {
  month: Month;
  news: MonthNews;
  amounts?: MonthAmounts;
  // What someone wrote over a line.
  corrections?: Readonly<Record<string, number>>;
  // Any month, with only what is paid in all of them: no yearly bonus, vacations nor final settlement.
  isUsual?: boolean;
}

export interface SettledMonth {
  facts: MonthFacts;
  agreed: AgreedPart;
  pending: PendingDatum[];
}

// Without knowing what the pay on top is, the draft shows it on account: it is pending, so nobody approves it so.
const agreedKindFrom = (read: SettingReader): AgreedKind | null =>
  read("agreedPay").content?.as === "none" ? null : (read("agreedKind").content?.kind ?? "onAccount");

const employmentFrom = ({ employee }: PayrollRecord, read: SettingReader): Employment =>
  ({
    ...{ startedOn: employee.startedOn, leftOn: employee.leftOn },
    ...{ ...read("hours").content, seniorityFrom: read("seniorityFrom").content },
  }) as Employment;

const amountsIn = (month: Month, amounts: MonthAmounts = {}): Values =>
  Object.fromEntries(
    amountIds.flatMap((id) => {
      const value = amounts[id];
      return value === undefined ? [] : [[id, [{ from: month, until: month, value, source: "" }]]];
    }),
  );

const factsFrom = (record: PayrollRecord, asked: AskedMonth): MonthFacts => {
  const { month, news, amounts, corrections = {}, isUsual = false } = asked;
  const read = readerFor(record, month);
  const employment = employmentFrom(record, read);
  const once = isUsual ? [] : onceConcepts({ month, employment, news });
  return {
    ...{ month, news, corrections, partialMonth: choicesFrom(read).partialMonth },
    employment,
    concepts: conceptsFrom(read, agreedKindFrom(read), once),
    values: { ...valuesFrom(record, read, month), ...amountsIn(month, amounts) },
  };
};

const taskAmountsOf = ({ amounts = {} }: AskedMonth): MonthAmounts =>
  Object.fromEntries(
    taskIds.flatMap((id) => (amounts[id] === undefined ? [] : [[id, amounts[id]] as const])),
  );

// On account, what is added is worked out every month, for a month without news: the cash shortage and the kilometres go on top, as
// nothing to it, unless the accountant says they are inside (RF-RS-57, RF-RS-60).
const onAccountExtra = (
  record: PayrollRecord,
  asked: AskedMonth,
  pay: Omit<AgreedPay, "yearsAt">,
): AgreedExtra => {
  const read = readerFor(record, asked.month);
  const { isTaskPayOnTop, isSeniorityAbsorbed } = choicesFrom(read);
  const amounts = isTaskPayOnTop ? { cashShortage: 0, driving: 0 } : taskAmountsOf(asked);
  const yearsAt = isSeniorityAbsorbed ? asked.month : (read("agreedPay").from as Month);
  return agreedExtra(factsFrom(record, { ...asked, amounts, isUsual: true }), { ...pay, yearsAt });
};

const extraFor = (record: PayrollRecord, asked: AskedMonth): AgreedPart => {
  const read = readerFor(record, asked.month);
  const { content: pay } = read("agreedPay");
  if (!pay || pay.as === "none") return null;
  const { content: kind } = read("agreedKind");
  return kind?.kind === "voluntary"
    ? { extra: kind.extra, isBelowScale: kind.extra === 0 }
    : onAccountExtra(record, asked, pay);
};

const withExtra = (facts: MonthFacts, agreed: AgreedPart): MonthFacts => {
  if (typeof agreed?.extra !== "number") return facts;
  const { month, values } = facts;
  const agreedValue = [{ from: month, until: month, value: agreed.extra, source: "" }];
  return { ...facts, values: { ...values, agreedExtra: agreedValue } };
};

export const settleMonth = (record: PayrollRecord, asked: AskedMonth): SettledMonth => {
  const agreed = extraFor(record, asked);
  const factsOf = (of: AskedMonth): MonthFacts => withExtra(factsFrom(record, of), agreed);
  const facts = factsOf(asked);
  // Also without what is not paid every month: while its amount is not written, the month alone says nothing.
  const usual = factsOf({ ...asked, amounts: taskAmountsOf(asked), corrections: {}, isUsual: true });
  return { facts, agreed, pending: pendingIn(record, { facts: [facts, usual], agreed }) };
};
