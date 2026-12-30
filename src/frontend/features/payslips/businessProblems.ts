// RF-RS-07 RF-GE-14: what is missing or wrong in the form of a business.
import { businessSchema } from "@modules/payslip/shared/peopleSchemas";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { boxProblems } from "./boxProblems";
import type { BusinessDraft } from "./businessDraftOf";
import { fieldKinds } from "./fieldKinds";
import { wrongTexts } from "./wrongTexts";

const boxes: readonly { key: keyof BusinessDraft; name: string; isOptional?: boolean }[] = [
  { key: "tradeName", name: "el nombre de fantasía", isOptional: true },
  { key: "legalName", name: "la razón social" },
  { key: "taxId", name: "el CUIT" },
  { key: "address", name: "el domicilio" },
  { key: "paymentPlace", name: "el lugar de pago", isOptional: true },
  { key: "firstMonth", name: "el primer mes" },
];
const wrongs: Partial<Record<keyof BusinessDraft, string>> = {
  taxId: wrongTexts.cuit,
  firstMonth: wrongTexts.month,
};

export const businessProblems = (draft: BusinessDraft): FormProblem[] =>
  boxProblems(
    boxes.map(({ key, ...box }) => ({
      ...{ ...box, id: `business-${key}`, typed: draft[key], schema: businessSchema.entries[key] },
      ...(key === "firstMonth" ? { read: fieldKinds.month.read } : {}),
      wrong: wrongs[key] ?? wrongTexts.text,
    })),
  );
