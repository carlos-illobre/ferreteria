// CU-11
// Inventario's store, for every piece of its screen (read it with useCount).
import { createContext } from "preact";
import type { CountActions } from "./countActions";
import type { Count } from "./createCount";

export type CountStore = Count & CountActions;

export const CountContext = createContext<CountStore | null>(null);
