// RF-GE-14: a form that says what it lacks: under each box, and next to its main button (FormButton), which can always be tapped.
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { createLeaves } from "./createLeaves";
import { focusBox } from "./focusBox";
import { FormContext, type FormState } from "./FormContext";
import { type FormProblem, withOwn } from "./formProblems";

export interface FormCheckProps {
  // In the order of the boxes; none, it can be saved.
  problems: readonly FormProblem[];
  children: ComponentChildren;
}

const useLeft = (): Pick<FormState, "hasLeft" | "leave"> => {
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const leaves = useMemo(() => createLeaves((id) => setLeft((before) => new Set([...before, id]))), []);
  useEffect(() => {
    const until = new AbortController();
    const { signal } = until;
    document.addEventListener("pointerdown", leaves.press, { signal, capture: true });
    for (const end of ["click", "pointercancel"]) document.addEventListener(end, leaves.release, { signal });
    return () => until.abort();
  }, []);
  return { hasLeft: (id) => left.has(id), leave: leaves.leave };
};

const useOwn = (): [ReadonlyMap<string, string>, FormState["setOwn"]] => {
  const [own, setAll] = useState<ReadonlyMap<string, string>>(new Map());
  const setOwn: FormState["setOwn"] = (id, wrong) =>
    setAll((before) => {
      const others = [...before].filter(([one]) => one !== id);
      return new Map(wrong === null ? others : [...others, [id, wrong]]);
    });
  return [own, setOwn];
};

export const FormCheck = ({ problems: known, children }: FormCheckProps): JSX.Element => {
  const [isTried, setTried] = useState(false);
  const [own, setOwn] = useOwn();
  const left = useLeft();
  const problems = withOwn(known, own);
  const tryIt = (): void => {
    setTried(true);
    if (problems[0]) focusBox(problems[0].id);
  };
  return (
    <FormContext.Provider value={{ ...left, problems, isTried, setOwn, try: tryIt }}>
      {children}
    </FormContext.Provider>
  );
};
