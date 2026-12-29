// RF-RS-07: the form of a business with its data.
import type { BusinessData } from "@modules/payslip/shared/peopleSchemas";

export type BusinessDraft = Record<keyof BusinessData, string>;

export const businessDraftOf = ({ legalName, tradeName, taxId, address }: BusinessData): BusinessDraft => ({
  ...{ legalName, tradeName: tradeName ?? "", taxId, address },
});
