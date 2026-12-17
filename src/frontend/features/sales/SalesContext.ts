// CU-10
// The day shown and its sales and cash register, for every piece of the screen (read it with useSales).
import { createContext } from "preact";
import type { Sales } from "./createSales";
import type { SalesActions } from "./salesActions";

export type SalesStore = Sales & SalesActions;

export const SalesContext = createContext<SalesStore | null>(null);
