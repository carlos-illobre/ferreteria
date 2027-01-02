// RF-LP-21 ADR-0067 §7: an answer is one tap and the last one imports, so the list waits a little before it: meanwhile whoever gave it may take it
// back. What is kept is when it is over: a closed page or a restart change nothing.
import { newId } from "@backend/app/newId";
import type { LastSaid, PathRun, ShownStep } from "./pathTypes";

// 0: it does not wait.
export const importWait = { seconds: 10 };

type Importing = Extract<ShownStep, { kind: "importing" }>;

// null: it is imported now. A list nobody was asked about has no answer to take back.
export const waitStep = ({ work, clock }: PathRun): Importing | null => {
  if (!work.last || !importWait.seconds) return null;
  const now = clock().getTime();
  work.importsAt ??= new Date(now + importWait.seconds * 1000).toISOString();
  return Date.parse(work.importsAt) > now ? { kind: "importing", at: work.importsAt } : null;
};

export const secondsLeft = ({ at }: Importing, now: Date): number =>
  Math.max(0, Math.ceil((Date.parse(at) - now.getTime()) / 1000));

// before: the work before the answer changed it. The answer before that one can not be taken back any more.
export const keepLast = (
  { work, clock, userId }: PathRun,
  { before, shown, text }: Pick<LastSaid, "before" | "shown" | "text">,
): void => {
  const last: LastSaid = {
    ...{ id: newId(clock()), text, userId: userId as string, shown },
    before: { ...before, last: null, importsAt: null },
  };
  Object.assign(work, { last, importsAt: null });
};
