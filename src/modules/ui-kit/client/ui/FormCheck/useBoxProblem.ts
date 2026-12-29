// RF-GE-14: what the box with an id says under it; null outside a form that is checked.
import { useContext } from "preact/hooks";
import { type BoxProblem, boxProblem } from "./boxProblem";
import { FormContext } from "./FormContext";

export const useBoxProblem = (id: string | undefined): BoxProblem | null =>
  boxProblem(useContext(FormContext), id);
