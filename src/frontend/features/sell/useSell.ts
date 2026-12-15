import { useStore } from "@lib/store/useStore";
import { SellContext, type SellStore } from "./SellContext";

export const useSell = (): SellStore => useStore(SellContext);
