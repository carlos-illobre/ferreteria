// The values of a block of parameters; a list of names has none.
import type { ParamBlock, ParamCell } from "./types";

export const cellsOf = (block: ParamBlock): ParamCell[] => {
  if (block.type === "tags") return [];
  return block.type === "value" ? [block.cell] : block.cells;
};
