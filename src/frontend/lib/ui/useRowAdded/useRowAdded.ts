// The entrance of a row: the first rows
// come up one after the other; a row added later springs in on its own, without a delay.
import { useContext, useState } from "preact/hooks";
import { RowsSettled } from "./RowsSettled";
import entry from "./rowEntry.module.css";

export const useRowAdded = (): string => {
  const settled = useContext(RowsSettled);
  const [isAdded] = useState(settled.current);
  // Both classes are in rowEntry.module.css.
  return String(isAdded ? entry.added : entry.row);
};
