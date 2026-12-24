// P-21 RF-AU-19: the filters of Actividad as the query of GET /api/audit/entries: each one set, and the dates as the
// instants their business days start and end in Buenos Aires (ADR-0023 §5), counted from the shop's today.
import { addDays } from "@modules/es-ar/shared/addDays";
import type { ActivityDates, ActivityFilters } from "@shared/audit/types";

const spans: Record<Exclude<ActivityDates, object>, number> = {
  all: 0,
  today: 0,
  yesterday: 1,
  week: 6,
  month: 29,
};

// The instant a business day starts.
const startOf = (day: string): string => new Date(`${day}T00:00:00.000-03:00`).toISOString();

const daysOf = (dates: ActivityDates, today: string): { from: string; to: string } | null => {
  if (typeof dates === "object") return dates;
  return dates === "all" ? null : { from: addDays(today, -spans[dates]), to: today };
};

const datesOf = (dates: ActivityDates, today: string): [string, string][] => {
  const days = daysOf(dates, today);
  return days === null
    ? []
    : [
        ["from", startOf(days.from)],
        ["to", startOf(addDays(days.to, 1))],
      ];
};

export const activityQuery = (filters: ActivityFilters, today: string, before?: number): string => {
  const pairs: [string, string | null | undefined][] = [
    ["doneBy", filters.doneBy],
    ["doneToKind", filters.doneTo?.kind],
    ["doneToId", filters.doneTo?.id],
    ["type", filters.type],
    ["group", filters.group],
    ["outcome", filters.outcome === "all" ? null : filters.outcome],
    ...datesOf(filters.dates, today),
    ["before", before === undefined ? null : String(before)],
  ];
  return new URLSearchParams(pairs.filter((pair): pair is [string, string] => Boolean(pair[1]))).toString();
};
