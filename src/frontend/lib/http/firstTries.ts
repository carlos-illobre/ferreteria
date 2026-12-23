// RF-AU-06 (ADR-0050 §4): the instant each action was first tried, by its Idempotency-Key, so a retry with the same
// key (a charge that waited for the connection, RF-GE-03) still says when the person did it. Forgotten once saved.
const tries = new Map<string, string>();

export const firstTries = {
  of: (key: string): string => {
    const at = tries.get(key) ?? new Date().toISOString();
    tries.set(key, at);
    return at;
  },
  forget: (key: string): void => {
    tries.delete(key);
  },
};
