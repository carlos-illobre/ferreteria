// RF-TE-17: a button that brings more rows ([data-more-rows]), pressed with the keyboard: the mark goes to the first of the
// new ones once they are on the page.
import { mark, marksIn } from "./marks";
import { onceThere } from "./onceThere";

// A click of the keyboard has no count of clicks.
const bringsMore = ({ target, detail }: MouseEvent): boolean =>
  detail === 0 && (target as Element).closest("[data-more-rows]") !== null;

// Returns how to stop.
export const watchMoreRows = (isOn: () => boolean): (() => void) => {
  const onClick = (event: MouseEvent): void => {
    if (!isOn() || !bringsMore(event)) return;
    const before = new Set(marksIn(document.body));
    onceThere(() => marksIn(document.body).find((row) => !before.has(row)), mark);
  };
  addEventListener("click", onClick, true);
  return () => removeEventListener("click", onClick, true);
};
