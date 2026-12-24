// P-21 RF-AU-19: the filters of Actividad as the query of GET /api/audit/entries: each one set, and the dates as the
// instants their business days start and end in Buenos Aires (ADR-0023 §5); a quick span, by its name (S4 UI-13).
import { dayInstants } from "@shared/audit/dayInstants";
import type { ActivityDates, ActivityFilters } from "@shared/audit/types";

// A quick span goes by its name (the server counts it from its own today: S4 UI-13); two days, as their instants.
const datesOf = (dates: ActivityDates): [string, string][] => {
  if (dates === "all") return [];
  if (typeof dates === "string") return [["span", dates]];
  const { from, to } = dayInstants(dates.from, dates.to);
  return [
    ["from", from],
    ["to", to],
  ];
};

export const activityQuery = (filters: ActivityFilters, before?: number): string => {
  const pairs: [string, string | null | undefined][] = [
    ["doneBy", filters.doneBy],
    ["doneToKind", filters.doneTo?.kind],
    ["doneToId", filters.doneTo?.id],
    ["type", filters.type],
    ["group", filters.group],
    ["outcome", filters.outcome === "all" ? null : filters.outcome],
    ...datesOf(filters.dates),
    ["before", before === undefined ? null : String(before)],
  ];
  return new URLSearchParams(pairs.filter((pair): pair is [string, string] => Boolean(pair[1]))).toString();
};
