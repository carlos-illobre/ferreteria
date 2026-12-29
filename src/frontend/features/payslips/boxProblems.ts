// RF-GE-14 RNF-30: what is missing or wrong in the boxes of a form, each by what may be written in it.
import * as v from "valibot";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";

export interface Box {
  id: string;
  // With its article: «el CUIL».
  name: string;
  typed: string;
  // Left empty, it is an answer.
  isOptional?: boolean;
  // What is read of it; undefined, it cannot be used. Without it, what was typed.
  read?: (typed: string) => unknown;
  schema?: v.GenericSchema;
  // What to do with it when it is wrong.
  wrong: string;
}

const isRight = ({ read = (typed) => typed, schema = v.unknown() }: Box, typed: string): boolean => {
  const value = read(typed);
  return value !== undefined && v.is(schema, value);
};

const problemOf = (box: Box): FormProblem[] => {
  const { id, name, wrong } = box;
  const typed = box.typed.trim();
  if (typed === "") return box.isOptional ? [] : [{ id, name }];
  return isRight(box, typed) ? [] : [{ id, name, wrong }];
};

export const boxProblems = (boxes: readonly Box[]): FormProblem[] => boxes.flatMap(problemOf);
