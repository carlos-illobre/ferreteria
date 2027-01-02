// Tests only (ADR-0046, RF-VE-13, RF-VE-09): what a person does with the cash register in the middle of a story, and each day's as its book and
// the screen say it.
import { expect } from "vitest";
import { postJson } from "@backend/app/postJson";
import { shopClock } from "@backend/app/shopClock";
import type { CashUncounted, SalesDay } from "@shared/sales/types";
import type { CounterStory } from "./counterStepsFixtures";
import type { Register } from "./registerBookFixtures";

const clock = (at: string): string => shopClock(new Date(at));

// Before the first sale, or the change said once a sale opened it.
const opens = async ({ shop, cash, pick }: CounterStory): Promise<string> => {
  const change = pick([0, 1000, 25_000.5]);
  const body = { day: cash.today, time: clock(cash.now), change };
  const { status } = await shop.app.request("/api/sales/open", postJson(body));
  expect(status).toBe(cash.registers.sayChange(cash.now, change) ? 200 : 409);
  return `opens with ${change}: ${status}`;
};

// Also one that closed by itself days ago.
const counts = async ({ shop, cash, pick }: CounterStory): Promise<string> => {
  const days = cash.registers.uncounted();
  if (!days.length) return "no cash register to count";
  const day = pick(days);
  const { status } = await shop.app.request("/api/sales/close", postJson({ day, counted: [] }));
  expect(status).toBe(200);
  (cash.registers.days[day] as Register).isCounted = true;
  return `counts ${day}`;
};

export const registerSteps = [opens, counts];

const sameClose = (shown: CashUncounted, kept: Register, told: string): void => {
  const { at, expected } = kept.closedAlone as NonNullable<Register["closedAlone"]>;
  expect([shown.time, shown.late], told).toEqual([clock(at), null]);
  // The book keeps no cents; the server does, one rounding for each means.
  expect(Math.abs(shown.expected - expected), told).toBeLessThanOrEqual(3);
};

export const sameRegisters = async (
  { shop, cash }: Pick<CounterStory, "shop" | "cash">,
  story: string,
): Promise<void> => {
  for (const [day, kept] of Object.entries(cash.registers.days)) {
    const told = `${day}, ${story}`;
    const answer = await shop.app.request(`/api/sales/day?date=${day}`);
    const { opening, close, uncounted } = (await answer.json()) as SalesDay;
    expect(opening, told).toMatchObject({ time: clock(kept.openedAt), change: kept.change });
    expect(Boolean(opening?.isAutomatic), told).toBe(kept.isAlone);
    const isLeft = !kept.isCounted && kept.closedAlone !== null;
    expect([close !== null, uncounted !== null], told).toEqual([kept.isCounted, isLeft]);
    if (uncounted) sameClose(uncounted, kept, told);
  }
};
