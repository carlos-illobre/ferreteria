// Tests only (ADR-0046): what the pieces of the invented year of use (yearFixtures) share: its size, the dice that decide
// everything, the ids and how rows go in.
import type { Insertable, Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export type Row<Table extends keyof Database> = Insertable<Database[Table]>;

export interface YearSize {
  products: number;
  days: number;
  salesPerDay: number;
  linesPerSale: number;
}

export interface Dice {
  // From 0 to below `sides`.
  roll: (sides: number) => number;
  // One of these.
  of: <One>(all: readonly One[]) => One;
  // True so many times in a hundred.
  chance: (percent: number) => boolean;
  // One thing so many times in a hundred, and another the rest.
  when: <One, Other>(percent: number, one: One, other: Other) => One | Other;
}

// Numbers that look random and are the same each time (mulberry32).
export const newDice = (seed: number): Dice => {
  let state = seed;
  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
  const roll = (sides: number): number => Math.floor(next() * sides);
  const chance = (percent: number): boolean => roll(100) < percent;
  return {
    roll,
    chance,
    of: (all) => all[roll(all.length)] as (typeof all)[number],
    when: (percent, one, other) => (chance(percent) ? one : other),
  };
};

// In pieces: a statement takes so many values.
export const insertAll = async <Table extends keyof Database>(
  db: Kysely<Database>,
  table: Table,
  rows: Row<Table>[],
): Promise<void> => {
  for (let from = 0; from < rows.length; from += 1000)
    await db
      .insertInto(table)
      .values(rows.slice(from, from + 1000))
      .execute();
};

export const productId = (index: number): string => `year-p${String(index).padStart(6, "0")}`;
export const customerId = (index: number): string => `year-c${index}`;
export const CUSTOMERS = 20;
