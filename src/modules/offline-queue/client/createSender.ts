// ADR-0060 §4: takes what waits to the server, one at a time and in order, from one tab of the browser at a time.
import type { QueueAnswer } from "../shared/types";
import { isHeld, type Queue } from "./createQueue";
import type { KeptEntry } from "./queueDb";

// One that fails while others pass must not stop them: after these times it is left behind, kept.
export const failuresMax = 3;

export interface SenderSetup {
  queue: Queue;
  // Takes one entry to the server. null: there was no answer (no network, or it took too long); it throws when the
  // server failed with this one.
  post: (entry: KeptEntry) => Promise<QueueAnswer | null>;
  now: () => number;
  // The name of the turn (navigator.locks).
  turn: string;
}

// What one round did.
export interface Sent {
  recorded: unknown[];
  review: unknown[];
  unreadable: number;
  // Some wait for another person to sign in here.
  hasOthers: boolean;
  // There was no answer: the server is out of reach.
  isCut: boolean;
}

type Next = "goOn" | "skipKey" | "stop";

interface Round extends SenderSetup {
  sent: Sent;
}

const settle = async ({ queue, sent }: Round, entry: KeptEntry, told: QueueAnswer): Promise<Next> => {
  if (told.result === "notNow") {
    sent.hasOthers ||= told.reason === "otherAccount";
    return "skipKey";
  }
  if (told.result === "unreadable") {
    sent.unreadable += 1;
    await queue.update({ ...entry, isUnreadable: true });
    return "goOn";
  }
  sent[told.result].push(told.answer);
  await queue.drop(entry);
  return "goOn";
};

const takeOne = async (round: Round, entry: KeptEntry): Promise<Next> => {
  // Its order counts: what comes after waits with it.
  if (isHeld(entry, round.now())) return "stop";
  try {
    const told = await round.post(entry);
    if (told) return await settle(round, entry, told);
    round.sent.isCut = true;
    return "stop";
  } catch {
    const failures = entry.failures + 1;
    await round.queue.update({ ...entry, failures });
    return failures < failuresMax ? "stop" : "goOn";
  }
};

const run = async (round: Round): Promise<Sent> => {
  const skipped = new Set<string>();
  const waiting = (await round.queue.entries()).filter(({ isUnreadable }) => !isUnreadable);
  for (const entry of waiting) {
    const next = skipped.has(entry.keyId) ? "goOn" : await takeOne(round, entry);
    if (next === "stop") break;
    if (next === "skipKey") skipped.add(entry.keyId);
  }
  return round.sent;
};

const nothingYet = (): Sent => ({ recorded: [], review: [], unreadable: 0, hasOthers: false, isCut: false });

// null: another tab is at it.
export const createSender = (setup: SenderSetup) => (): Promise<Sent | null> =>
  navigator.locks.request(setup.turn, { ifAvailable: true }, async (lock) =>
    lock ? run({ ...setup, sent: nothingYet() }) : null,
  );
