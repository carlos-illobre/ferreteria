// RF-GE-14: for a box that reads what is typed in it (a date): what is wrong with it, or null. False outside a form that is checked: there
// the box says it itself.
import { useContext, useEffect } from "preact/hooks";
import { FormContext } from "./FormContext";

export const useOwnProblem = (id: string | undefined, wrong: string | null): boolean => {
  const form = useContext(FormContext);
  useEffect(() => {
    if (id === undefined) return undefined;
    form?.setOwn(id, wrong);
    return () => form?.setOwn(id, null);
  }, [id, wrong]);
  return form !== null && id !== undefined;
};
