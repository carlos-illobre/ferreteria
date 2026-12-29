// RF-RS-57 RF-RS-64: the data that are asked: what the pay on top is, only with an agreed pay; whether a cashier collects money, never.
import type { SettingView } from "@modules/payslip/shared/payrollViews";
import type { Contents, SettingId } from "@modules/payslip/shared/settings";

export const askedSettings = (settings: readonly SettingView[]): SettingView[] => {
  const contentOf = (id: SettingId): unknown => settings.find(({ setting }) => setting === id)?.content;
  const hidden = new Set<SettingId>();
  if ((contentOf("agreedPay") as Contents["agreedPay"] | undefined)?.as === "none") hidden.add("agreedKind");
  if (String(contentOf("category")).startsWith("cashier")) hidden.add("collectsMoney");
  return settings.filter(({ setting }) => !hidden.has(setting));
};
