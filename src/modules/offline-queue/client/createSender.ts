// ADR-0060 §4: takes what waits to the server, one at a time and in order, from one tab of the browser at a time.
import type { NotNowReason, QueueAnswer } from "../shared/types";
import type { Queue } from "./createQueue";
import type { KeptEntry } from "./queueDb";

export interface SenderSetup {
  queue: Queue;
  // Takes one entry to the server, with a time limit of the host's: one that never answers would keep every tab waiting.
  // null: there was no answer (no network, or it took too long); it throws when the server failed with this one.
  post: (entry: KeptEntry) => Promise<QueueAnswer | null>;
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
  // The server took others but not these, now: too many, or a key it does not know.
  isRefused: boolean;
  // There was no answer: the server is out of reach.
  isCut: boolean;
  // It stopped before the end: the rest is still to go (one that can be undone, that failed, or a cut).
  hasMore: boolean;
}

type Next = "goOn" | "skipKey" | "stop";

interface Round extends SenderSetup {
  sent: Sent;
  // Another person's the server already looked at: they are not asked for again on this page.
  looked: Set<number>;
}

const notNow = ({ queue, sent, looked }: Round, entry: KeptEntry, reason?: NotNowReason): Next => {
  if (reason === "closedAccount") {
    queue.closedAccount(entry);
    return "goOn";
  }
  const isOthers = reason === "otherAccount" || reason === "otherChecked";
  if (isOthers) sent.hasOthers = true;
  else sent.isRefused = true;
  if (reason !== "otherChecked") return "skipKey";
  looked.add(entry.order);
  return "goOn";
};

const settle = async (round: Round, entry: KeptEntry, told: QueueAnswer): Promise<Next> => {
  const { queue, sent } = round;
  if (told.result === "notNow") return notNow(round, entry, told.reason);
  if (told.result === "unreadable") {
    sent.unreadable += 1;
    queue.unreadable(entry);
    return "goOn";
  }
  sent[told.result].push(told.answer);
  await queue.drop(entry);
  return "goOn";
};

const answerOf = async (round: Round, entry: KeptEntry): Promise<Next> => {
  let told: QueueAnswer | null;
  try {
    told = await round.post(entry);
  } catch {
    return round.queue.failed(entry) ? "goOn" : "stop";
  }
  if (told) return settle(round, entry, told);
  round.sent.isCut = true;
  return "stop";
};

// As it is now, not as it was when the round began: it may have been undone meanwhile.
const takeOne = async (round: Round, listed: KeptEntry): Promise<Next> => {
  if (round.looked.has(listed.order)) {
    round.sent.hasOthers = true;
    return "goOn";
  }
  const entry = await round.queue.take(listed);
  if (entry === "gone") return "goOn";
  // Its order counts: what comes after waits with it.
  return entry === "held" ? "stop" : answerOf(round, entry);
};

const run = async (round: Round): Promise<Sent> => {
  const skipped = new Set<string>();
  for (const entry of await round.queue.toSend()) {
    const next = skipped.has(entry.keyId) ? "goOn" : await takeOne(round, entry);
    if (next === "stop") {
      round.sent.hasMore = true;
      break;
    }
    if (next === "skipKey") skipped.add(entry.keyId);
  }
  return round.sent;
};

const nothingYet = (): Sent => ({
  ...{ recorded: [], review: [], unreadable: 0 },
  ...{ hasOthers: false, isRefused: false, isCut: false, hasMore: false },
});

// Asked while a round goes on, here or in another tab, it waits for its turn: what was added meanwhile goes too.
// Asked many times while it waits, it is one round.
export const createSender = (setup: SenderSetup): (() => Promise<Sent>) => {
  let next: Promise<Sent> | null = null;
  const looked = new Set<number>();
  const ask = async (): Promise<Sent> => {
    try {
      return await navigator.locks.request(setup.turn, () => {
        next = null;
        return run({ ...setup, looked, sent: nothingYet() });
      });
    } catch (error) {
      // Refused its turn, or failed in it: the next time asks again.
      next = null;
      throw error;
    }
  };
  return () => (next ??= ask());
};
