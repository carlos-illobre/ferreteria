// RF-RS-57 RF-RS-60 to RF-RS-62 ADR-0061 §3: a month's facts from what is stored, and what still stops its approval. The draft is
// worked out with what is only proposed; nothing is approved while anything is pending.
import { agreedExtra, type AgreedExtra } from "./agreedExtra";
import type { AgreedKind } from "./commerceConcepts";
import type { Employment, Month, MonthFacts, MonthNews, Values } from "./monthTypes";
import { type PendingDatum, pendingIn } from "./pendingData";
import { readerFor, type SettingReader } from "./settingReader";
import type { PayrollRecord } from "./settledRows";
import { choicesFrom, conceptsFrom, valuesFrom } from "./settledValues";

export interface AskedMonth {
  month: Month;
  news: MonthNews;
  // The amounts asked every month (the cash shortage, the kilometres, the income tax) and what someone wrote over a line.
  amounts?: Values;
  corrections?: Readonly<Record<string, number>>;
}

export interface SettledMonth {
  facts: MonthFacts;
  // Null when no pay was agreed.
  agreed: AgreedExtra | null;
  pending: PendingDatum[];
}

// Without knowing what the pay on top is, the draft shows it on account: it is pending, so nobody approves it so.
const agreedKindFrom = (read: SettingReader): AgreedKind | null =>
  read("agreedPay").content?.as === "none" ? null : (read("agreedKind").content ?? "onAccount");

const employmentFrom = ({ employee }: PayrollRecord, read: SettingReader): Employment =>
  ({
    ...{ startedOn: employee.startedOn, leftOn: employee.leftOn },
    ...{ ...read("hours").content, seniorityFrom: read("seniorityFrom").content },
  }) as Employment;

const factsFrom = (record: PayrollRecord, asked: AskedMonth): MonthFacts => {
  const { month, news, amounts, corrections = {} } = asked;
  const read = readerFor(record, month);
  return {
    ...{ month, news, corrections, partialMonth: choicesFrom(read).partialMonth },
    employment: employmentFrom(record, read),
    concepts: conceptsFrom(read, agreedKindFrom(read)),
    values: { ...valuesFrom(record, read, month), ...amounts },
  };
};

// The month everything counts from in the pay agreed, and the one whose years of seniority count. Voluntary, it is worked out
// once, with everything as it was when it was agreed; on account, every month (RF-RS-57).
const monthsFor = (read: SettingReader, month: Month): { counted: Month; yearsAt: Month } => {
  // Nobody proposes a pay agreed: if there is one, someone confirmed it from a month on.
  const since = read("agreedPay").from as Month;
  if (agreedKindFrom(read) === "voluntary") return { counted: since, yearsAt: since };
  return { counted: month, yearsAt: choicesFrom(read).isSeniorityAbsorbed ? month : since };
};

const extraFor = (record: PayrollRecord, asked: AskedMonth): AgreedExtra | null => {
  const read = readerFor(record, asked.month);
  const { content: pay } = read("agreedPay");
  if (!pay || pay.as === "none") return null;
  const { counted, yearsAt } = monthsFor(read, asked.month);
  return agreedExtra(factsFrom(record, { ...asked, month: counted }), { ...pay, yearsAt });
};

const withExtra = (facts: MonthFacts, agreed: AgreedExtra | null): MonthFacts => {
  if (typeof agreed?.extra !== "number") return facts;
  const { month, values } = facts;
  const agreedValue = [{ from: month, until: month, value: agreed.extra, source: "" }];
  return { ...facts, values: { ...values, agreedExtra: agreedValue } };
};

export const settleMonth = (record: PayrollRecord, asked: AskedMonth): SettledMonth => {
  const agreed = extraFor(record, asked);
  const facts = withExtra(factsFrom(record, asked), agreed);
  return { facts, agreed, pending: pendingIn(record, facts) };
};
