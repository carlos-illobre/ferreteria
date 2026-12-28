// RF-GE-05 (S11 NEW-7): every operation of sendWithUndo the person was told was done and the server does not have yet:
// waiting for its «Deshacer», on its way, or failed and waiting for «Reintentar». The host keeps them when the person
// leaves.
import { toastList, type ToastItem } from "./toastList";
import { sendingNow, waitingSends, type Unsaved } from "./waitingSends";

const failedOf = ({ text, failure }: ToastItem): Unsaved[] =>
  failure?.key ? [{ key: failure.key, failedText: text, savedText: failure.retriedText }] : [];

export const unsaved = (): Unsaved[] => [
  ...[...waitingSends, ...sendingNow].map(({ key, failedText, savedText }) => ({
    key,
    failedText,
    savedText,
  })),
  ...toastList.value.flatMap(failedOf),
];
