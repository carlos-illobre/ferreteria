// S11 NEW-7: what the other tabs could not save when the person left on this one: told here, where they are. This tab
// cannot send it, so its notices go when somebody comes in.
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";

let isExpected = false;
let notices: (() => void)[] = [];

const show = (text: string): (() => void) =>
  showFailure({ text, retriedText: "", onRetry: async () => false });

export const unsavedElsewhere = {
  // The person left here.
  expect: (): void => void (isExpected = true),
  tell: (texts: string[]): void => {
    if (isExpected) notices.push(...texts.map(show));
  },
  forget: (): void => {
    isExpected = false;
    notices.forEach((close) => close());
    notices = [];
  },
};
