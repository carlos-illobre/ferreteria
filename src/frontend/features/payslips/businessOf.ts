// RF-RS-07: what is typed of a business as it is stored; null if something is missing or wrong.
import * as v from "valibot";
import { type BusinessData, businessSchema } from "@modules/payslip/shared/peopleSchemas";
import type { BusinessDraft } from "./businessDraftOf";

export const businessOf = (draft: BusinessDraft): BusinessData | null => {
  const data = { ...draft, tradeName: draft.tradeName.trim() || null };
  const { success, output } = v.safeParse(businessSchema, data);
  return success ? output : null;
};
