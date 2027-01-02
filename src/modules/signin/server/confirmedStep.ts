// RF-US-29 (ADR-0047 §8): what a confirmation was asked for, when it is for one step only (the host names it, a new one each
// time): it is kept with the challenge or the code, so the fingerprint given for something else never counts as given for that step. In
// memory, as the challenges: a restart in between only asks again.
import type { Challenges } from "./challenges";

const askedKey = (tokenHash: string): string => `step:${tokenHash}`;
const confirmedKey = (tokenHash: string): string => `confirmed:${tokenHash}`;

interface StepOf {
  tokenHash: string;
  now: Date;
}

const put = (
  challenges: Challenges,
  key: string,
  { step, now }: { step: string | null; now: Date },
): void => {
  challenges.take(key, now);
  if (step !== null) challenges.put(key, step, now);
};

export const confirmedStep = {
  // With the challenge just given.
  asked: (challenges: Challenges, { tokenHash, now }: StepOf, step: string | null): void =>
    put(challenges, askedKey(tokenHash), { step, now }),
  askedFor: (challenges: Challenges, { tokenHash, now }: StepOf): string | null =>
    challenges.take(askedKey(tokenHash), now) ?? null,
  // The session confirmed: the last confirmation is the one that counts.
  given: (challenges: Challenges, { tokenHash, now }: StepOf, step: string | null): void =>
    put(challenges, confirmedKey(tokenHash), { step, now }),
  // Once.
  take: (challenges: Challenges, { tokenHash, now }: StepOf): string | null =>
    challenges.take(confirmedKey(tokenHash), now) ?? null,
};
