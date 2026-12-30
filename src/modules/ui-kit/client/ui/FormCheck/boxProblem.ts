// RF-GE-14: what a box says under it: what is wrong, once the person left it; what is missing, once they tried to save.
import type { FormState } from "./FormContext";
import { type FormProblem, underBox } from "./formProblems";

export interface BoxProblem {
  text: string;
  // Of the text, so the box points to it.
  id: string;
  // Read aloud when it comes up on its own; after a try, the cursor takes there.
  isAlone: boolean;
}

type Known = Pick<FormState, "problems" | "isTried" | "hasLeft">;

const isSaid = ({ isTried, hasLeft }: Known, { id, wrong, line }: FormProblem): boolean =>
  line === undefined && (isTried || (wrong !== undefined && hasLeft(id)));

export const boxProblem = (form: Known | null, id: string | undefined): BoxProblem | null => {
  const problem = form?.problems.find((one) => one.id === id);
  if (!form || !problem || !isSaid(form, problem)) return null;
  return { text: underBox(problem), id: `${problem.id}-problem`, isAlone: !form.isTried };
};
