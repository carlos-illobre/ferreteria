// CU-10: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { SalesContext, type SalesStore } from "./SalesContext";

export const useSales = (): SalesStore => useStore(SalesContext);
