// RF-RS-11 RF-RS-61: «Lo que falta completar» in a month: each datum with whose it is and since which month, once.
import type { Kysely } from "kysely";
import type { Month, MonthNews } from "../shared/monthTypes";
import type { OwnedDatum } from "../shared/payrollViews";
import { type OwnerKind, settings } from "../shared/settings";
import { lastVersion } from "../shared/lastVersion";
import { settleWritten, type WrittenMonth } from "../shared/writtenFor";
import { employedIn } from "./employedIn";
import { firstOpenOf } from "./openMonths";
import { readRecord } from "./readRecord";
import { agreementId } from "../shared/agreementId";
import type { PayslipTables } from "./tables";
import { writtenMonth } from "./writtenMonth";

const noNews: MonthNews = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};

interface Person {
  id: string;
  business_id: string;
  month: Month;
  // What is written in their receipt of the month, if it is the one asked for: it may need more than a month without news.
  written?: Omit<WrittenMonth, "month"> | undefined;
}

// The month in which each one is asked for: the first they have no receipt of; whoever left before it needs nothing. today: the month
// it is, for a business that never said its first one.
const eachInTheirs = async (db: Kysely<PayslipTables>, today: Month): Promise<Person[]> => {
  const query = db.selectFrom("payslip_employee").select(["id", "business_id", "started_on", "left_on"]);
  const people = await query.orderBy("name").orderBy("id").execute();
  const months = await Promise.all(people.map(({ id }) => firstOpenOf(db, id)));
  return people
    .map((person, at) => ({ ...person, month: months[at] ?? today }))
    .filter(({ started_on: from, left_on: to, month }) => from <= `${month}-31` && (to ?? month) >= month);
};

const inOne = async (db: Kysely<PayslipTables>, month: Month): Promise<Person[]> => {
  const query = db.selectFrom("payslip_receipt").select(["employee_id", "news", "amounts", "corrections"]);
  const receipts = await query.where("month", "=", month).where("number", "is", null).execute();
  const written = new Map(receipts.map((one) => [one.employee_id, writtenMonth(one)]));
  return (await employedIn(db, month)).map((person) => ({
    ...{ ...person, month, written: written.get(person.id) },
  }));
};

const lackedBy = async (db: Kysely<PayslipTables>, person: Person): Promise<OwnedDatum[]> => {
  const {
    id,
    business_id: business,
    month,
    written = { news: noNews, amounts: {}, writtenFor: null },
  } = person;
  const owners: Record<OwnerKind, string> = { employee: id, business, agreement: agreementId };
  const record = await readRecord(db, id);
  return settleWritten(record, { month, ...written }).pending.map((datum) => {
    const { setting } = datum;
    const isScale = setting === "scale";
    const written = isScale ? record.scales : record.rows.filter((row) => row.setting === setting);
    const ownerId = owners[isScale ? "agreement" : settings[setting].owner];
    return { ownerId, version: lastVersion(written), month, ...datum };
  });
};

// Lacked by several, it counts from the first month it is lacked in.
const onceEach = (lacked: readonly OwnedDatum[]): OwnedDatum[] => {
  const found = new Map<string, OwnedDatum>();
  for (const datum of lacked) {
    const key = `${datum.ownerId} ${datum.setting}`;
    const known = found.get(key);
    found.set(key, known && known.month <= datum.month ? known : datum);
  }
  return [...found.values()];
};

export interface PendingAsked {
  // Of a receipt's month; without it, each employee in their own.
  month?: Month | undefined;
  today: Month;
}

export const listPending = async (
  db: Kysely<PayslipTables>,
  { month, today }: PendingAsked,
): Promise<OwnedDatum[]> => {
  const people = month ? await inOne(db, month) : await eachInTheirs(db, today);
  const lacked: OwnedDatum[] = [];
  for (const person of people) lacked.push(...(await lackedBy(db, person)));
  return onceEach(lacked);
};
