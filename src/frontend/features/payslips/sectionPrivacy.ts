// RF-RS-47: the amounts start hidden each time the section opens; the header's eye shows them until it is left, and then the eye goes
// back to how it was for the other screens.
import { privacy } from "@lib/privacy/privacy";

const screens = /\/(employees|employee\/[^/]+|business|pay-scale|pay-missing)$/;

// How the eye was outside; null while the section is not open.
let outside: boolean | null = null;

export const sectionPrivacy = {
  enter: (): void => {
    if (outside !== null) return;
    outside = privacy.isPrivate.value;
    privacy.show(false);
  },
  // path: where the person goes.
  leave: (path: string): void => {
    if (outside === null || screens.test(path)) return;
    privacy.show(!outside, { isKept: true });
    outside = null;
  },
};
