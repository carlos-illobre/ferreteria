// RF-RS-73: the answers of a screen's rows; leaving it, what waits for its «Deshacer» is saved.
import { useEffect, useMemo, useRef } from "preact/hooks";
import { createQuickAnswers, type QuickAnswers } from "./createQuickAnswers";

export const useQuickAnswers = (reload: () => void): QuickAnswers => {
  // The screen gives another one each time it is drawn.
  const latest = useRef(reload);
  latest.current = reload;
  const answers = useMemo(() => createQuickAnswers(() => latest.current()), []);
  useEffect(() => answers.leave, []);
  return answers;
};
