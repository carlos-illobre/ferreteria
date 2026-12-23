// CU-03: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { AnomaliesContext, type AnomaliesStore } from "./AnomaliesContext";

export const useAnomalies = (): AnomaliesStore => useStore(AnomaliesContext);
