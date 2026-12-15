import { createContext } from "preact";

// True once a table or list has painted its first rows: a row mounted later was added.
export const RowsSettled = createContext<{ current: boolean }>({ current: false });
