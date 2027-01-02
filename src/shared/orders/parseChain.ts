// RF-CO-05: the discounts as somebody types them: «10+5+3», «10 5 3», «10-5-3» or «10% + 5%», with a decimal comma. «+5» alone
// adds one to those there are. What is not understood is never half read: it says why, and nothing is saved. The VAT,
// a surcharge and an amount in pesos are no discounts.
import { type DiscountChain, chainMaxSteps, WHOLE_E2 } from "./discountChain";

export type ParsedChain =
  { chain: DiscountChain; problem?: undefined } | { chain?: undefined; problem: string };

export const chainProblems = {
  vat: "El IVA se suma solo al final.",
  surcharge: "Acá van solo descuentos: no se pueden sumar recargos.",
  money: "El descuento va en porcentaje, no en pesos.",
  comma: "La coma es para los decimales: separá los descuentos con «+».",
  decimals: "Hasta dos decimales, como 7,25.",
  range: "Cada descuento tiene que ser mayor que 0 y menor que 100.",
  many: `Hasta ${chainMaxSteps} descuentos.`,
  unread: "No se entiende. Escribilo así: 10+5+3.",
} as const;

const vatRates = new Set(["21", "10,5", "27"]);

// The same signs and decimals, whatever was typed.
const tidy = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/(\d)\.(?=\d)/g, "$1,")
    .replace(/%/g, " ")
    .trim();

const addsVat = (text: string): boolean =>
  [...text.matchAll(/\+\s*([\d,]+)/g)].some(([, added = ""]) => vatRates.has(added));

// Where the «+» adds something instead of taking it away: after a «−», or alone before the VAT («+21»).
const signProblem = (text: string): string | null => {
  const isMixed = /\+.*-|-.*\+/.test(text);
  const isAdding = isMixed || /^\+[^+]*$/.test(text);
  if (isAdding && addsVat(text)) return chainProblems.vat;
  return isMixed ? chainProblems.surcharge : null;
};

const textProblem = (text: string): string | null => {
  const [named] = /iva|\$/.exec(text) ?? [];
  if (named) return named === "$" ? chainProblems.money : chainProblems.vat;
  return /[^\d,+\-\s]/.test(text) ? chainProblems.unread : signProblem(text);
};

const stepProblem = (step: string): string | null => {
  if (!/^\d+(,\d+)?$/.test(step)) return chainProblems.comma;
  return /,\d{3}/.test(step) ? chainProblems.decimals : null;
};

const stepE2 = (step: string): number => Math.round(Number(step.replace(",", ".")) * 100);

const chainProblem = (chain: DiscountChain): string | null => {
  if (chain.some((step) => step <= 0 || step >= WHOLE_E2)) return chainProblems.range;
  return chain.length > chainMaxSteps ? chainProblems.many : null;
};

// 0 alone is none.
const readSteps = (steps: string[], before: DiscountChain): ParsedChain => {
  const problem = steps.map(stepProblem).find((each) => each !== null);
  if (problem) return { problem };
  const typed = steps.map(stepE2);
  const chain = [...before, ...(typed.length === 1 && typed[0] === 0 ? [] : typed)];
  const wrong = chainProblem(chain);
  return wrong ? { problem: wrong } : { chain };
};

// current: the ones there are, for «+5».
export const parseChain = (typed: string, current: DiscountChain = []): ParsedChain => {
  const text = tidy(typed);
  const problem = textProblem(text);
  if (problem) return { problem };
  const steps = text.split(/[\s+-]+/).filter(Boolean);
  return readSteps(steps, text.startsWith("+") ? current : []);
};
