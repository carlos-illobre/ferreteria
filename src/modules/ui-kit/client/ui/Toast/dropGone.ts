// RF-GE-05 RF-US-24 (S5 UI-1): what waits for its «Deshacer», and what failed and waits for «Reintentar», on a place
// the person can no longer open (a permission taken away) goes unsent: the server would refuse it. The host says which
// places are gone and learns how many went, to tell the person.
import { toastList } from "./toastList";
import { waitingSends } from "./waitingSends";

export const dropGone = (isGone: (place: string) => boolean): number => {
  const waiting = [...waitingSends].filter(({ place }) => isGone(place));
  waiting.forEach(({ drop }) => drop());
  const failed = toastList.value.filter(({ failure }) => failure && isGone(failure.place ?? ""));
  if (failed.length) toastList.value = toastList.value.filter((toast) => !failed.includes(toast));
  return waiting.length + failed.length;
};
