// S5 SRV-10 (ADR-0052 §1, RF-AN-01, RF-AN-04): the anomalies a person sees, a page at a time: the open ones first
// (neither reviewed nor closed), then the others, each part newest first; only the kinds whose permission they hold,
// narrowed by kind and from a day, filtered in the query. Each page says how many the filters leave over the whole set
// and where the next one starts; without a visible kind, nothing is asked.
import type { Expression, ExpressionBuilder, Kysely, SqlBool } from "kysely";
import type { AnomalyRow, AnomalyViewer } from "../shared/types";
import { visibleKinds } from "../shared/visibleKinds";
import { anomalyRowOf } from "./anomalyRowOf";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";

// Where a page ends: in which part, and the last one's instant and id.
export interface AnomalyCursor {
  isOpen: boolean;
  createdAt: string;
  id: string;
}

export interface AnomalyPageQuery {
  // Only these kinds (among the visible ones).
  kinds?: string[];
  // Only from this day on («2026-12-20»).
  sinceDay?: string;
  // With the reviewed and closed ones, after the open ones.
  isDoneShown: boolean;
  after?: AnomalyCursor;
  limit: number;
}

export interface AnomalyPage {
  rows: AnomalyRow[];
  // How many the filters leave, over every page.
  total: number;
  next: AnomalyCursor | null;
}

type Eb = ExpressionBuilder<AnomalyTables, "anomaly">;

const openOf = (eb: Eb, isOpen: boolean): Expression<SqlBool> =>
  isOpen
    ? eb.and([eb("reviewed_at", "is", null), eb("closed_at", "is", null)])
    : eb.or([eb("reviewed_at", "is not", null), eb("closed_at", "is not", null)]);

const afterOf = (eb: Eb, after: AnomalyCursor): Expression<SqlBool> =>
  eb.or([
    eb("created_at", "<", after.createdAt),
    eb.and([eb("created_at", "=", after.createdAt), eb("id", "<", after.id)]),
  ]);

const typesOf = (setup: AnomalySetup, viewer: AnomalyViewer, query: AnomalyPageQuery): string[] => {
  const visible = visibleKinds(setup.kinds, viewer).map(({ id }) => id);
  return query.kinds ? visible.filter((id) => query.kinds?.includes(id)) : visible;
};

const filtered = (db: Kysely<AnomalyTables>, types: string[], sinceDay?: string) => {
  const base = db.selectFrom("anomaly").where("type", "in", types);
  return sinceDay ? base.where("day", ">=", sinceDay) : base;
};

interface Part {
  types: string[];
  query: AnomalyPageQuery;
  isOpen: boolean;
  limit: number;
}

const partOf = async (
  db: Kysely<AnomalyTables>,
  { types, query, isOpen, limit }: Part,
): Promise<AnomalyRow[]> => {
  const after = query.after?.isOpen === isOpen ? query.after : undefined;
  const rows = await filtered(db, types, query.sinceDay)
    .selectAll()
    .where((eb) => (after ? eb.and([openOf(eb, isOpen), afterOf(eb, after)]) : openOf(eb, isOpen)))
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .limit(limit)
    .execute();
  return rows.map(anomalyRowOf);
};

const totalOf = async (
  db: Kysely<AnomalyTables>,
  types: string[],
  query: AnomalyPageQuery,
): Promise<number> => {
  const { total } = await filtered(db, types, query.sinceDay)
    .select((eb) => eb.fn.countAll<number | string>().as("total"))
    .where((eb) => (query.isDoneShown ? eb.lit(true) : openOf(eb, true)))
    .executeTakeFirstOrThrow();
  // PostgreSQL answers counts as text.
  return Number(total);
};

const cursorOf = (row: AnomalyRow): AnomalyCursor => ({
  isOpen: !row.reviewedAt && !row.closedAt,
  createdAt: row.createdAt,
  id: row.id,
});

// The open part, unless the page starts among the others; then the others, while the page is not full.
const rowsOf = async (db: Kysely<AnomalyTables>, types: string[], query: AnomalyPageQuery) => {
  // One more than the page, to know whether another follows.
  const wanted = query.limit + 1;
  const isAmongDone = query.after !== undefined && !query.after.isOpen;
  const open = isAmongDone ? [] : await partOf(db, { types, query, isOpen: true, limit: wanted });
  if (!query.isDoneShown || open.length === wanted) return open;
  return [...open, ...(await partOf(db, { types, query, isOpen: false, limit: wanted - open.length }))];
};

export const pageAnomalies = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  { viewer, ...query }: AnomalyPageQuery & { viewer: AnomalyViewer },
): Promise<AnomalyPage> => {
  const types = typesOf(setup, viewer, query);
  if (types.length === 0) return { rows: [], total: 0, next: null };
  const rows = await rowsOf(db, types, query);
  // The extra one says another page follows, after the last of this one (a page holds at least one).
  return {
    rows: rows.slice(0, query.limit),
    total: await totalOf(db, types, query),
    next: rows.length > query.limit ? cursorOf(rows[query.limit - 1] as AnomalyRow) : null,
  };
};
