// RF-RS-20 RF-RS-21 RF-GE-14: what is missing or wrong in a new pay scale, box by box.
import { scaleSchema } from "@modules/payslip/shared/scaleContent";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { boxProblems } from "./boxProblems";
import { fieldKinds } from "./fieldKinds";
import { readAmounts } from "./readAmounts";
import { readBasics } from "./readBasics";
import type { ScaleDraft } from "./scaleDraftOf";
import { scaleOf } from "./scaleOf";
import { wrongTexts } from "./wrongTexts";

const amounts = [
  {
    key: "basics",
    name: "los básicos",
    read: (typed: string) => Object.values(readBasics(typed)).slice(0, 1).flat(),
  },
  { key: "raise", name: "el aumento", read: readAmounts },
  { key: "recovery", name: "la recomposición", read: readAmounts },
  { key: "windows", name: "el adicional por vidrieras", read: readAmounts },
] as const;

const idOf = (key: string): string => `scale-${key}`;

const amountProblem = ({ key, name, read }: (typeof amounts)[number], typed: string): FormProblem[] => {
  if (typed.trim() === "") return [{ id: idOf(key), name }];
  try {
    read(typed);
    return [];
  } catch (error) {
    return [{ id: idOf(key), name, wrong: (error as Error).message }];
  }
};

// Each can be read, and they do not have the same months: the first one that differs from the basic pays.
const unevenProblem = (draft: ScaleDraft): FormProblem => {
  const [basics, ...others] = amounts;
  const months = basics.read(draft.basics).length;
  const { key, name } = others.find((one) => one.read(draft[one.key]).length !== months) ?? basics;
  const wrong = "Cada fila tiene que traer un importe por mes, los mismos meses en todas.";
  return { id: idOf(key), name, wrong };
};

export const scaleProblems = (draft: ScaleDraft): FormProblem[] => {
  const { entries } = scaleSchema.pipe[0];
  const head = boxProblems([
    {
      ...{ id: idOf("name"), name: "el nombre del acuerdo", typed: draft.name },
      ...{ schema: entries.name, wrong: wrongTexts.text },
    },
    {
      ...{ id: idOf("source"), name: "de dónde sale", typed: draft.source },
      ...{ schema: entries.source, wrong: wrongTexts.text },
    },
    {
      ...{ id: idOf("from"), name: "el primer mes", typed: draft.from },
      ...{ read: fieldKinds.month.read, wrong: wrongTexts.month },
    },
  ]);
  const problems = [...head, ...amounts.flatMap((one) => amountProblem(one, draft[one.key]))];
  if (problems.length > 0 || scaleOf(draft)) return problems;
  return [unevenProblem(draft)];
};
