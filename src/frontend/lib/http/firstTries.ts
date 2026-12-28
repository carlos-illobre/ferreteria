// The actions not saved yet, by their Idempotency-Key. RF-AU-06 (ADR-0050 §4): the instant each was first tried, so a
// retry with the same key (a charge that waited for the connection, RF-GE-03) still says when the person did it. S11 NEW-7:
// and, of a JSON one, what it sends, so the app can keep it for whoever did it. Forgotten once saved.
export interface FirstTry {
  at: string;
  path: string;
  body: unknown;
}

const tries = new Map<string, Partial<FirstTry> & Pick<FirstTry, "at">>();

export const firstTries = {
  of: (key: string): string => {
    const { at } = tries.get(key) ?? { at: new Date().toISOString() };
    tries.set(key, { ...tries.get(key), at });
    return at;
  },
  // What a JSON action sends, from its first try.
  note: (key: string, path: string, body: unknown): void =>
    void tries.set(key, { at: firstTries.of(key), path, body }),
  // One kept from another page goes again as it was.
  resume: (key: string, first: FirstTry): void => void tries.set(key, first),
  // null: not a JSON action, or already saved.
  sentWith: (key: string): FirstTry | null => {
    const first = tries.get(key);
    return first?.path === undefined ? null : (first as FirstTry);
  },
  forget: (key: string): void => {
    tries.delete(key);
  },
};
