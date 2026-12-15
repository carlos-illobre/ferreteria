import { createContext } from "preact";
import type { CountActions } from "./countActions";
import type { CountStore } from "./createCount";

export type CountState = CountStore & CountActions;

// Inventario's state, for every piece of its screen (read it with useCount).
export const CountContext = createContext<CountState | null>(null);
