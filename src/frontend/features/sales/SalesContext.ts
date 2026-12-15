import { createContext } from "preact";
import type { Sales } from "./createSales";

// The day shown and its sales and cash register, for every piece of the screen (read it with useSales).
export const SalesContext = createContext<Sales | null>(null);
