import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { BoardColumn } from "./boardTypes";

export interface PhoneColumn {
  active: number;
  activeRef: RefObject<number>;
  go: (index: number) => void;
}

const indexOf = (columns: BoardColumn[], id: string | undefined): number =>
  Math.max(
    0,
    columns.findIndex((c) => c.id === id),
  );

// The column shown on the phone: the screen may set it (column) and hears when the user changes it.
export const usePhoneColumn = <C extends string>(
  columns: BoardColumn<C>[],
  column: C | undefined,
  onChange: ((id: C) => void) | undefined,
): PhoneColumn => {
  const [active, setActive] = useState(() => indexOf(columns, column));
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    if (column !== undefined) setActive(indexOf(columns, column));
  }, [column]);
  const go = (index: number): void => {
    const next = columns[index];
    if (next && index !== activeRef.current) onChange?.(next.id);
    setActive(index);
  };
  return { active, activeRef, go };
};
