// RF-RS-57 RF-RS-61: what each datum of an employee says, with what this month adds to it: how much the pay on top is, on account (a
// voluntary one already says its own), and how many years they have.
import { countText } from "@modules/es-ar/shared/countText";
import { fullYears } from "@modules/payslip/shared/fullYears";
import type { OrdinaryMonth, SettingView } from "@modules/payslip/shared/payrollViews";
import type { Contents } from "@modules/payslip/shared/settings";
import { datumTexts } from "./datumTexts";
import { formatCents } from "./formatCents";

export interface MonthOf {
  month: string;
  ordinary: OrdinaryMonth | null;
}

const extraIn = (content: unknown, ordinary: OrdinaryMonth | null): string => {
  const isOnAccount = (content as Contents["agreedKind"]).kind === "onAccount";
  return ordinary && isOnAccount ? `${formatCents(ordinary.extra, { isShort: true })} · ` : "";
};
const yearsIn = (since: string, month: string): string => {
  const years = fullYears(since, month);
  return years === 0 ? "" : ` · ${countText(years, "año")}`;
};

export const sayOfEmployee =
  ({ month, ordinary }: MonthOf) =>
  (view: SettingView): string => {
    const { setting, content } = view;
    const said = datumTexts[setting].say(view);
    if (setting === "agreedKind") return `${extraIn(content, ordinary)}${said}`;
    return setting === "seniorityFrom" ? `${said}${yearsIn(String(content), month)}` : said;
  };
