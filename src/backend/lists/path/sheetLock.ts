// ADR-0067 §7: one thing at a time with each sheet: two people who answer at once, or an answer while it is being read.
const turns = new Map<string, Promise<unknown>>();

export const sheetLock = async <Done>(sheetId: string, act: () => Promise<Done>): Promise<Done> => {
  const before = turns.get(sheetId) ?? Promise.resolve();
  const turn = before.then(act, act);
  turns.set(sheetId, turn);
  try {
    return await turn;
  } finally {
    if (turns.get(sheetId) === turn) turns.delete(sheetId);
  }
};
