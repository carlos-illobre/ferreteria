// RF-RS-21: the basic pays pasted from a sheet: a row for each category, by its name or, without names, in the agreement's order. It
// throws what is wrong, to say it.
import { categories } from "@modules/payslip/shared/commerceScale";
import { foldText } from "@modules/es-ar/shared/foldText";
import { countText } from "@modules/es-ar/shared/countText";
import { readAmounts } from "./readAmounts";

const idOf = (name: string): string => {
  const found = categories.find((one) => foldText(one.name) === foldText(name));
  if (!found) throw new Error(`«${name}» no es una categoría del convenio.`);
  return found.id;
};

const requireAll = (basics: Readonly<Record<string, number[]>>): void => {
  const missing = categories.filter(({ id }) => !(id in basics)).map(({ name }) => name);
  if (missing.length === 1) throw new Error(`Falta el básico de ${missing.join("")}.`);
  if (missing.length > 1) throw new Error(`Faltan los básicos de ${countText(missing.length, "categoría")}.`);
};

export const readBasics = (typed: string): Record<string, number[]> => {
  const lines = typed.split(/\r?\n/).filter((line) => line.trim() !== "");
  const rows = lines.map((line, at) => {
    const start = line.search(/[\d$]/);
    const name = line.slice(0, start).trim();
    return [name === "" ? String(categories[at]?.id) : idOf(name), readAmounts(line.slice(start))] as const;
  });
  const basics = Object.fromEntries(rows);
  requireAll(basics);
  return basics;
};
