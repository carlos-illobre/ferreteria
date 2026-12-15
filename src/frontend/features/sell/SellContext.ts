import { createContext } from "preact";
import type { Sell } from "./createSell";
import type { SellActions } from "./sellActions";

export type SellStore = Sell & SellActions;

// The sale in progress, for every piece of Vender (read it with useSell).
export const SellContext = createContext<SellStore | null>(null);
