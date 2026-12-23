// CU-03 RF-AN-01 RF-AN-02 RF-AN-03
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { listAnomalies } from "./api";
import { AnomaliesContext, type AnomaliesStore } from "./AnomaliesContext";
import { anomaliesActions, countOpen } from "./anomaliesActions";
import { AnomaliesDesktop } from "./components/AnomaliesDesktop";
import { AnomaliesPhone } from "./components/AnomaliesPhone";
import { createAnomalies } from "./createAnomalies";

const loadAnomalies = async (isPhone: boolean): Promise<AnomaliesStore> => {
  const items = await listAnomalies();
  const anomalies = createAnomalies(items, isPhone);
  countOpen(items);
  return { ...anomalies, ...anomaliesActions(anomalies) };
};

// Anomalías: what came out different from what was expected, to look at calmly and resolve in one tap.
export const AnomaliesScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const store = useLoaded(() => loadAnomalies(isPhone), [isPhone]);
  if (!store) return null;
  return (
    <AnomaliesContext.Provider value={store}>
      {isPhone ? <AnomaliesPhone /> : <AnomaliesDesktop />}
    </AnomaliesContext.Provider>
  );
};
