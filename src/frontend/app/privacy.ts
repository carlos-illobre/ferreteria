import { signal } from "@preact/signals";
import { localValue } from "@lib/storage/localValue";

const KEY = "app-private";
const isPrivate = signal(localValue.read(KEY) === "1");

const paint = (isOn: boolean): void => {
  if (isOn) document.documentElement.dataset["private"] = "";
  else delete document.documentElement.dataset["private"];
};
paint(isPrivate.value);

// The eye hides the internal numbers (costs, list prices, margins) behind asterisks, like banking apps;
// what the customer pays stays visible (docs/ux/lineamientos.md). Remembered for every screen.
// Screens read privacy.isPrivate to mask their internal numbers.
export const privacy = {
  isPrivate,
  toggle: (): void => {
    isPrivate.value = !isPrivate.value;
    localValue.write(KEY, isPrivate.value ? "1" : "0");
    paint(isPrivate.value);
  },
};
