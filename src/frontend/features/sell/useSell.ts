import { useContext } from "preact/hooks";
import type { Sell } from "./createSell";
import { SellContext } from "./SellContext";

export const useSell = (): Sell => useContext(SellContext) as Sell;
