// RF-GE-05 (S11 NEW-7): everything the person was told was done and is not saved, for when they leave: what waits for its
// «Deshacer» goes now, with what is already on its way (sendWaiting); what had failed goes again only if they say so, one
// by one: they may have done it again by hand since (S11 NEW-18).
import { dropFailures } from "./dropFailures";
import { dropWaiting } from "./dropWaiting";
import { toastList, type ToastFailure, type ToastItem } from "./toastList";
import { sendingNow, type Unsaved } from "./waitingSends";

// The notices being tried again from here, and when each ends.
const retrying = new Map<string, Promise<void>>();

const stateOf = (id: string, failure: ToastFailure): Unsaved["state"] => {
  if (retrying.has(id)) return "waiting";
  return failure.isUnsure?.() ? "unsure" : "failed";
};
const failedOf = ({ id, text, failure }: ToastItem): Unsaved[] =>
  failure && !failure.isLoad
    ? [{ id: String(id), text, kind: failure.kind, state: stateOf(String(id), failure) }]
    : [];

export const unsaved = (): Unsaved[] => [
  ...[...sendingNow].map(({ id, text, kind }) => ({ id, text, kind, state: "waiting" as const })),
  ...toastList.value.flatMap(failedOf),
];

export const dropOne = (id: string): void => {
  toastList.value = toastList.value.filter((toast) => String(toast.id) !== id);
};

// Sends that one again, with its same key; its notice goes once saved.
export const retryOne = (id: string): Promise<void> => {
  const failure = toastList.value.find((toast) => String(toast.id) === id)?.failure;
  if (!failure) return Promise.resolve();
  const ended = retrying.get(id) ?? failure.onRetry().then((isSaved) => (isSaved ? dropOne(id) : undefined));
  retrying.set(id, ended);
  return ended.finally(() => retrying.delete(id));
};

// Settles once nothing is on its way.
export const retriesEnded = async (): Promise<void> => void (await Promise.all(retrying.values()));

export const dropUnsaved = (): void => {
  dropWaiting();
  dropFailures();
};
