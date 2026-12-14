import { createContext } from "preact";
import type { Sell } from "./createSell";

// The sale in progress, for every piece of Vender (read it with useSell).
export const SellContext = createContext<Sell | null>(null);
