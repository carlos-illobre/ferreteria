// RF-RS-07 RF-RS-30: the form of a business with its data.
import type { StoredBusiness } from "@modules/payslip/shared/payrollViews";
import type { BusinessData } from "@modules/payslip/shared/peopleSchemas";
import { monthText } from "./monthText";

export type BusinessDraft = Record<keyof BusinessData, string>;

export const businessDraftOf = (
  business: Omit<StoredBusiness, "id" | "version" | "hasLogo">,
): BusinessDraft => {
  const { legalName, tradeName, taxId, address, firstMonth, paymentPlace } = business;
  return {
    ...{ legalName, tradeName: tradeName ?? "", taxId, address },
    paymentPlace: paymentPlace ?? "",
    firstMonth: firstMonth === null ? "" : monthText(firstMonth),
  };
};
