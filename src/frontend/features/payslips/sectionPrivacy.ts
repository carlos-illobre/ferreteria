// RF-RS-47: the amounts start hidden each time the section opens; the header's eye shows them until it is left, and then the eye goes
// back to how it was for the other screens.
import { privacy } from "@lib/privacy/privacy";

const screens = /\/(payslips|payslip\/[^/]+|employees|employee\/[^/]+|business|pay-scale|pay-missing)$/;

export const sectionPrivacy = {
  enter: privacy.startHidden,
  // path: where the person goes.
  leave: (path: string): void => {
    if (!screens.test(path)) privacy.endHidden();
  },
};
