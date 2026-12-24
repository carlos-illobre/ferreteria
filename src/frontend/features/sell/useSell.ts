// CU-09: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { SellContext, type SellStore } from "./SellContext";

export const useSell = (): SellStore => useStore(SellContext);
