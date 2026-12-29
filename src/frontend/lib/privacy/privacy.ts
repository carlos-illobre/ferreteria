// The eye hides the internal numbers (costs, list prices, margins) behind asterisks, like banking apps,
// on every screen and in everything that appears later; what is marked data-keep (what the customer
// pays) stays visible. Remembered.
import { signal } from "@preact/signals";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { hiddenText } from "./hiddenText";
import { textNodes } from "./textNodes";

const KEY = "app-private";
const isPrivate = signal(localValue.read(KEY) === "1");

const onChange = (records: MutationRecord[]): void => {
  for (const record of records) {
    if (record.target instanceof Text) {
      hiddenText.forget(record.target);
      hiddenText.mask(record.target);
    }
    record.addedNodes.forEach((node) => textNodes(node).forEach(hiddenText.mask));
  }
  // Our own writes are not changes to mask again.
  observer.takeRecords();
};
const observer = new MutationObserver(onChange);

const paint = (isOn: boolean): void => {
  const root = document.documentElement;
  if (!isOn) {
    observer.disconnect();
    delete root.dataset["private"];
    textNodes(document.body).forEach(hiddenText.restore);
    return;
  }
  root.dataset["private"] = "";
  textNodes(document.body).forEach(hiddenText.mask);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
};
paint(isPrivate.value);

const show = (isShown: boolean, { isKept = false } = {}): void => {
  isPrivate.value = !isShown;
  if (isKept) localValue.write(KEY, isShown ? "0" : "1");
  paint(!isShown);
};

export const privacy = {
  isPrivate,
  toggle: (): void => show(isPrivate.value, { isKept: true }),
  // Remembered only if asked: a section that starts hidden (RF-RS-47) does not change how the others are.
  show,
};
