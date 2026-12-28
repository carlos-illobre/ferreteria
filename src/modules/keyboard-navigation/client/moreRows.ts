// RF-TE-17: a button that brings more rows ([data-more-rows]), pressed with the keyboard: the mark goes to the first of the
// new ones once they are on the page, unless the person did something else meanwhile.
import { mark, marksIn } from "./marks";

// A click of the keyboard has no count of clicks.
const bringsMore = ({ target, detail }: MouseEvent): boolean =>
  detail === 0 && (target as Element).closest("[data-more-rows]") !== null;

// Returns how to stop.
export const watchMoreRows = (isOn: () => boolean): (() => void) => {
  // The rows there were when it was pressed.
  let before: Set<HTMLElement> | null = null;
  const look = (): void => {
    const first = before && marksIn(document.body).find((row) => !before?.has(row));
    if (!first) return;
    before = null;
    mark(first);
  };
  const onClick = (event: MouseEvent): void => {
    if (isOn() && bringsMore(event)) before = new Set(marksIn(document.body));
  };
  const forget = (): void => {
    before = null;
  };
  const listening = new AbortController();
  const options = { signal: listening.signal, capture: true };
  addEventListener("click", onClick, options);
  addEventListener("keydown", forget, options);
  addEventListener("mousedown", forget, options);
  const observer = new MutationObserver(look);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    listening.abort();
    observer.disconnect();
  };
};
