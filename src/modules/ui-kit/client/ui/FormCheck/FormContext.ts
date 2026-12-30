// RF-GE-14: what the boxes and the main button of a form know of each other.
import { createContext } from "preact";
import type { FormProblem } from "./formProblems";

export interface FormState {
  problems: readonly FormProblem[];
  // Its main button was tapped with something missing or wrong: from then on each box says its own.
  isTried: boolean;
  hasLeft: (id: string) => boolean;
  leave: (id: string) => void;
  setOwn: (id: string, wrong: string | null) => void;
  try: () => void;
}

export const FormContext = createContext<FormState | null>(null);
