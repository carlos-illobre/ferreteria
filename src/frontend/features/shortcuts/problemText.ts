// CU-24 (P-25): why the key pressed did not stay, as the screen says it.
import { comboText } from "@modules/shortcuts/shared/comboText";
import type { WhyNot } from "@modules/shortcuts/shared/allowed";
import { isTaken, type KeyProblem } from "./keyProblem";

const whyTexts: Record<WhyNot, (keys: string) => string> = {
  browser: (keys) => `${keys} la usa el navegador; elegí otra.`,
  navigation: () => "Esa tecla es para moverse.",
  shape: () => "Usá Alt y una letra.",
};

export const problemText = (problem: KeyProblem): string => {
  const keys = comboText(problem.keys);
  if (!isTaken(problem)) return whyTexts[problem.why](keys);
  // The same action of several screens has one name («Buscar»).
  const [first, ...others] = new Set(problem.names);
  const taken = `${keys} ya es «${first}»${others.length ? " y otras acciones" : ""}.`;
  return problem.isLeftWithout ? `${taken} Si la usás acá, queda sin tecla.` : taken;
};
