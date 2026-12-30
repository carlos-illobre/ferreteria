// RF-RS-60 RF-GE-14: what is missing or wrong in the form of a datum the accountant fills in.
import * as v from "valibot";
import type { SettingId } from "@modules/payslip/shared/settings";
import { settings } from "@modules/payslip/shared/settings";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { boxProblems } from "./boxProblems";
import { contentOf } from "./contentOf";
import type { DatumField, Draft, FieldKind } from "./datumText";
import { fieldKinds } from "./fieldKinds";
import { wrongTexts } from "./wrongTexts";

const names: Partial<Record<FieldKind, (label: string) => string>> = {
  yesNo: () => "elegir Sí o No",
  pick: (label) => `elegir «${label}»`,
};
const nameOf = ({ kind, label }: DatumField): string => names[kind]?.(label) ?? `«${label}»`;
const wrongs: Partial<Record<FieldKind, string>> = wrongTexts;
const wrongOf = (kind: FieldKind): string => wrongs[kind] ?? wrongTexts.text;
export const datumBoxId = (key: string): string => `datum-${key}`;

// The box what is wrong is said under: the one it is of or, one against another, the first.
const boxOf = (fields: readonly DatumField[], wrongKey: unknown): DatumField[] =>
  [...fields.filter(({ key }) => key === wrongKey), ...fields.filter(({ isKept }) => !isKept)].slice(0, 1);

// Each one can be read, and still it cannot be so: over its limit, or one against another.
const problemsOfWhole = (setting: SettingId, fields: readonly DatumField[], draft: Draft): FormProblem[] => {
  const { issues } = v.safeParse(settings[setting].schema, contentOf(fields, draft)?.content);
  const wrong = "Ese valor no puede ser: revisalo.";
  return (issues ?? [])
    .slice(0, 1)
    .flatMap(({ path }) => boxOf(fields, path?.[0]?.key))
    .map((field) => ({ id: datumBoxId(field.key), name: nameOf(field), wrong }));
};

export const datumProblems = (
  setting: SettingId,
  fields: readonly DatumField[],
  draft: Draft,
): FormProblem[] => {
  // What it goes by is answered in its own row, not here.
  const first = fields.find(({ isKept, key }) => isKept && !draft[key]);
  if (first) return [{ id: datumBoxId(first.key), name: "", line: `Primero contestá «${first.label}».` }];
  const asked = fields.filter(({ isAsked }) => isAsked?.(draft) ?? true);
  const problems = boxProblems(
    asked.map((field) => ({
      ...{ id: datumBoxId(field.key), name: nameOf(field), typed: draft[field.key] ?? "" },
      ...{ isOptional: field.isOptional === true, read: fieldKinds[field.kind].read },
      wrong: wrongOf(field.kind),
    })),
  );
  return problems.length > 0 ? problems : problemsOfWhole(setting, asked, draft);
};
