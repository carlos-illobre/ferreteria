// CU-02: the search of Parámetros. Every word typed starts a word of the section, the name, the description, the names of a set's
// values or its other words, accents and case aside; so «ia» finds the AI cap and not every «ganancia».
import { foldText } from "@modules/es-ar/shared/foldText";
import { cellsOf } from "@shared/admin/cellsOf";
import type { ParamBlock, ParamGroup } from "@shared/admin/types";
import { otherWords, shopHoursDesc, shopHoursName } from "./paramLooks";

const wordsOf = (text: string): string[] =>
  foldText(text)
    .split(/[^a-z0-9ñ%$]+/)
    .filter(Boolean);

// «recargos» finds «recargo».
const singular = (word: string): string => (word.length > 4 ? word.replace(/s$/, "") : word);

export const isFound = (text: string, query: string): boolean => {
  const words = wordsOf(text);
  return wordsOf(query)
    .map(singular)
    .every((typed) => words.some((word) => word.startsWith(typed)));
};

export const blockIdOf = (block: ParamBlock): string => (block.type === "value" ? block.cell.id : block.id);

const textOf = (group: ParamGroup, block: ParamBlock): string => {
  const own = block.type === "value" ? [block.cell.name, block.cell.desc] : [block.name, block.desc];
  const names = cellsOf(block).map(({ name }) => name);
  return [group.name, group.desc, ...own, ...names, otherWords[blockIdOf(block)]].join(" ");
};

// RF-CF-16: «Datos públicos», which has no parameters.
export const isPublicDataFound = (query: string): boolean =>
  isFound(`Datos públicos Se ven fuera de la aplicación ${otherWords["public"]}`, query);

// RF-CF-04: the shop's hours, which are no parameters either.
export const isShopHoursFound = (query: string): boolean =>
  isFound(`${shopHoursName} ${shopHoursDesc} ${otherWords["hours"]}`, query);

// The blocks of a section that match; all of them with nothing typed.
export const foundBlocks = (group: ParamGroup, query: string): ParamBlock[] =>
  group.blocks.filter((block) => isFound(textOf(group, block), query));
