// RF-GE-05 (S11 NEW-7): everything the person was told was done and is not saved goes now, once: what waits for its
// «Deshacer», what is on its way and what had failed and waits for «Reintentar». unsavedTexts says what is left, as its
// notices say it.
import { sendWaiting } from "./sendWaiting";
import { toastList, type ToastFailure } from "./toastList";
import { sendingNow } from "./waitingSends";

const retry = async (id: number, { onRetry }: ToastFailure): Promise<void> => {
  if (await onRetry()) toastList.value = toastList.value.filter((toast) => toast.id !== id);
};

export const sendUnsaved = async (): Promise<void> => {
  const retries = toastList.value.flatMap(({ id, failure }) => (failure ? [() => retry(id, failure)] : []));
  await Promise.all([sendWaiting(), ...retries.map((again) => again())]);
};

export const unsavedTexts = (): string[] => [
  ...[...sendingNow].map(({ failedText }) => failedText),
  ...toastList.value.filter(({ failure }) => failure).map(({ text }) => text),
];
