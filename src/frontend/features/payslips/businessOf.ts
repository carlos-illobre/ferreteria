// RF-RS-07: what is typed of a business as it is stored; null if something is missing or wrong.
import * as v from "valibot";
import { type BusinessData, businessSchema } from "@modules/payslip/shared/peopleSchemas";
import type { BusinessDraft } from "./businessDraftOf";
import { fieldKinds } from "./fieldKinds";

export const businessOf = (draft: BusinessDraft): BusinessData | null => {
  const firstMonth = fieldKinds.month.read(draft.firstMonth.trim());
  const data = {
    ...draft,
    tradeName: draft.tradeName.trim() || null,
    paymentPlace: draft.paymentPlace.trim() || null,
    firstMonth,
  };
  const { success, output } = v.safeParse(businessSchema, data);
  return success ? output : null;
};
