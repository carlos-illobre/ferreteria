// RF-GE-02 RF-VE-08 RF-CC-03: money the server refused because what the screen said had changed: a notice that stays, on
// any screen, until the window that asks again is seen. «Reintentar» works if it is again as it was said.
import { retrying, showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";

export interface RefusedSave {
  // What the notice of a failed save says, and why this time.
  failedText: string;
  because: string;
  savedText: string;
  send: (key: string) => Promise<unknown>;
}

// Returns what hides it.
export const noticeRefused = ({ failedText, because, savedText, send }: RefusedSave): (() => void) => {
  // Refused on a «Reintentar»: its notice would be refused for ever. Only the one being tried, not another alike.
  toastList.value = toastList.value.filter(({ id, text }) => !(retrying.has(id) && text === failedText));
  return showFailure({
    text: `${failedText}: ${because}`,
    retriedText: savedText,
    isClosable: true,
    onRetry: () =>
      send(crypto.randomUUID()).then(
        () => true,
        () => false,
      ),
  });
};
