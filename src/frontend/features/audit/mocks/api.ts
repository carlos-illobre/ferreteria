// The mock backend of Actividad (P-21, ADR-0046, ADR-0050 §9): what api.ts exports, answered in memory. The state
// comes from /audit?audit=<scenario>: «changed», someone changed the record outside the app; «empty», nothing yet;
// «checkFails», «Revisar el registro» does not come back; «missing», the last entries are missing.
// «long», entries that test how names and refusals are drawn (longEntries).
// Pages of 15 here (50 on the server), so «Ver más» shows with the invented entries.
import { mockDelay } from "@lib/dev/mockDelay";
import { HttpError } from "@lib/http/HttpError";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import type {
  ActivityCheck,
  ActivityChoices,
  ActivityDates,
  ActivityEntry,
  ActivityFilters,
  ActivityItem,
  ActivityOpening,
  ActivityPage,
  ActivityTarget,
} from "@shared/audit/types";
import { auditKeepingNotices } from "./auditKeepingMocks";
import { mockEntries, mockPeople } from "./activityEntries";
import { longEntries } from "./longEntries";

const PAGE = 15;
// The mocks' today (src/frontend/domain/mocks/today.ts's day).
const TODAY = "2026-12-11";

const noFilters: ActivityFilters = {
  doneBy: null,
  doneTo: null,
  type: null,
  group: null,
  dates: "all",
  outcome: "all",
};

const scenario = (): string | null => new URLSearchParams(globalThis.location?.search).get("audit");

// «long» (S4 UI-2 to UI-4): a word of 60 letters, a name that would turn its phrase, and actions not done on top.
const all = (): ActivityEntry[] => {
  if (scenario() === "empty") return [];
  return scenario() === "long" ? [...longEntries, ...mockEntries] : mockEntries;
};

// The business day of each entry, in Buenos Aires (UTC−3), and how many days before the mocks' today it is.
const dayOf = (at: string): string => new Date(Date.parse(at) - 3 * 3600_000).toISOString().slice(0, 10);
const daysAgo = (at: string, today: string): number =>
  (Date.parse(today) - Date.parse(dayOf(at))) / 86_400_000;

const spans: Record<Exclude<ActivityDates, object>, number> = {
  all: Infinity,
  today: 0,
  yesterday: 1,
  week: 6,
  month: 29,
};

const isInDates = (at: string, dates: ActivityDates, today: string): boolean => {
  if (typeof dates === "object") return dayOf(at) >= dates.from && dayOf(at) <= dates.to;
  return daysAgo(at, today) <= spans[dates];
};

const fits = (entry: ActivityEntry, filters: ActivityFilters, today: string): boolean =>
  (!filters.doneBy || entry.who.id === filters.doneBy) &&
  (!filters.doneTo ||
    entry.shown.some(({ kind, id }) => kind === filters.doneTo?.kind && id === filters.doneTo.id)) &&
  (!filters.type || entry.type === filters.type) &&
  (!filters.group || auditTypeCatalog.get(entry.type)?.group === filters.group) &&
  (filters.outcome === "all" || entry.outcome === filters.outcome) &&
  isInDates(entry.at, filters.dates, today);

// What the list carries of an entry: the rest is asked for when it opens.
const itemOf = (entry: ActivityEntry): ActivityItem => {
  const { id, seq, at, userId, type, outcome, outcomeCode, counts, targets, who, when, day, shown } = entry;
  return { id, seq, at, userId, type, outcome, outcomeCode, counts, targets, who, when, day, shown };
};

// The newest first; before: the seq the page starts under (the last of the page before).
// The spans from the mocks' today, as the server counts them from its own (S4 UI-13).
export const listActivity = async (filters: ActivityFilters, before?: number): Promise<ActivityPage> => {
  const found = all().filter(
    (entry) => fits(entry, filters, TODAY) && (before === undefined || entry.seq < before),
  );
  return mockDelay(250, { items: found.slice(0, PAGE).map(itemOf), hasMore: found.length > PAGE });
};

export const getActivityEntry = async (id: string): Promise<ActivityEntry> =>
  mockDelay(120, all().find((entry) => entry.id === id) as ActivityEntry);

// Who acted and what was touched, once each, for «Hecho por» and «Hecho a».
const choices = (): ActivityChoices => {
  const targets = new Map<string, ActivityTarget>();
  for (const { shown } of all())
    for (const target of shown) targets.set(`${target.kind}:${target.id}`, target);
  return { today: TODAY, people: all().length ? mockPeople : [], targets: [...targets.values()] };
};

// The screen's first page, with what the filters offer and its notices.
export const openActivity = async (): Promise<ActivityOpening> => ({
  ...(await listActivity(noFilters)),
  choices: choices(),
  notices: auditKeepingNotices(),
});

// RF-AU-13: the chain walked; it takes a moment.
// «checkFails»: the check does not come back (S4 UI-9).
export const checkActivity = async (): Promise<ActivityCheck> => {
  if (scenario() === "checkFails") {
    await mockDelay(600, null);
    throw new HttpError({ kind: "loadFailed", status: 503, code: null, message: "unavailable" });
  }
  return mockDelay(
    1400,
    scenario() === "changed"
      ? { isWhole: false, brokenAt: "la entrada del 5 de marzo a las 10:02" }
      : scenario() === "missing"
        ? { isWhole: false, brokenAt: null }
        : { isWhole: true, checked: 12345, since: "3 de enero" },
  );
};

export { getAuditKeeping, saveAuditKeeping } from "./auditKeepingMocks";
