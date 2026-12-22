// Joins the host's groups of kinds, one per area, into one record keyed by kind id (ADR-0056 §2 and §3). It throws
// on a repeated id or an empty permission or place, so a host that builds it at start does not start.
import type { NoticeKindDeclaration, NoticeKinds } from "./types";

type Joined<Groups extends readonly NoticeKinds[]> = Groups extends readonly [
  infer First,
  ...infer Rest extends readonly NoticeKinds[],
]
  ? First & Joined<Rest>
  : unknown;

const check = (id: string, { permission, place }: NoticeKindDeclaration, seen: ReadonlySet<string>): void => {
  if (seen.has(id)) throw new Error(`Notice kind ${id} is declared twice.`);
  if (permission === "") throw new Error(`Notice kind ${id} has an empty permission.`);
  if (place === "") throw new Error(`Notice kind ${id} has an empty place.`);
};

export const buildNoticeKinds = <const Groups extends readonly NoticeKinds[]>(
  ...groups: Groups
): Joined<Groups> => {
  const kinds: Record<string, NoticeKindDeclaration> = {};
  for (const [id, kind] of groups.flatMap((group) => Object.entries(group))) {
    check(id, kind, new Set(Object.keys(kinds)));
    kinds[id] = kind;
  }
  return kinds as Joined<Groups>;
};
