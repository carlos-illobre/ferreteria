// RF-SC-11, RF-SC-18 (ADR-0060 §6, §7): whether the server answers, by what happens with the app's own requests and never by
// what the browser believes of its network; and what time it is there, for as long as it does not.
import { signal } from "@preact/signals";
import { createTrueTime } from "@modules/offline-queue/client/createTrueTime";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";

const KEY = "ferrebress-time";
const hourMs = 60 * 60 * 1000;

const time = createTrueTime({
  clock: () => Date.now(),
  stopwatch: () => performance.now(),
  kept: { read: () => sessionValue.read(KEY), write: (value) => sessionValue.write(KEY, value) },
});

const isCut = signal(false);

export const serverContact = {
  // The last request got no answer.
  isCut,
  // An answer, with its time when it says it; null: there was none.
  onAnswer: (date: string | null): void => {
    const at = new Date(date ?? NaN);
    if (!Number.isNaN(at.getTime())) time.heard(at);
    isCut.value = false;
  },
  onSilence: (): void => void (isCut.value = true),
  now: time.now,
  // The server's time in its last answer; null: there was none.
  heardAt: time.heardAt,
  mark: time.mark,
  // It cannot be known when the last answer was.
  isUnknown: (): boolean => time.sinceHeard() === Infinity,
  // How long since the last answer reaches the limit, in hours.
  isTooLong: (hours: number): boolean => time.sinceHeard() >= hours * hourMs,
};
