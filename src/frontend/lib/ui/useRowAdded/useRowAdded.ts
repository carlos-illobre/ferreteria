import { useContext, useState } from "preact/hooks";
import { RowsSettled } from "./RowsSettled";
import entry from "./rowEntry.module.css";

// The entrance of a row (docs/ux/maqueta/fb.css .fb-anim-rows and kit.css .enter-row): the first rows
// come up one after the other; a row added later springs in on its own, without a delay.
export const useRowAdded = (): string => {
  const settled = useContext(RowsSettled);
  const [isAdded] = useState(settled.current);
  return isAdded ? (entry.added ?? "") : (entry.row ?? "");
};
