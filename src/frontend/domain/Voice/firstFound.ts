// RF-VE-21 RNF-11: the first way to write what was said that finds something. Among 50.000 products each try takes what a search does, and
// several times more on a phone: the page draws and hears between them, and there is a limit to how many and for how long.
const MOST_TRIES = 20;
const LONGEST_MS = 800;

export interface FindingOf {
  finds: (query: string) => boolean;
  // Nobody waits for it any more.
  isDropped: () => boolean;
}

const nextTurn = (): Promise<void> => new Promise((done) => setTimeout(done));

const search = async (
  queries: readonly string[],
  { finds, isDropped }: FindingOf,
): Promise<string | null> => {
  const end = performance.now() + LONGEST_MS;
  for (const query of queries) {
    if (finds(query)) return query;
    await nextTurn();
    if (isDropped() || performance.now() >= end) break;
  }
  return null;
};

// With nothing found, the likeliest. Null: dropped, or nothing to try.
export const firstFound = async (queries: readonly string[], of: FindingOf): Promise<string | null> => {
  const found = await search(queries.slice(0, MOST_TRIES), of);
  return of.isDropped() ? null : (found ?? queries[0] ?? null);
};
