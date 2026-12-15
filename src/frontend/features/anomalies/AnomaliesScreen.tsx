// CU-03 RF-AN-01 RF-AN-02 RF-AN-03
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { listAnomalies } from "./api";
import { AnomaliesContext, type AnomaliesStore } from "./AnomaliesContext";
import { anomalyActions, countOpen } from "./anomalyActions";
import { AnomaliesDesktop } from "./components/AnomaliesDesktop";
import { AnomaliesPhone } from "./components/AnomaliesPhone";
import { createAnomalies } from "./createAnomalies";

// Anomalías: what came out different from what was expected, to look at calmly and resolve in one tap.
export const AnomaliesScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const [store, setStore] = useState<AnomaliesStore | null>(null);
  useEffect(() => {
    void listAnomalies().then((items) => {
      const anomalies = createAnomalies(items, isPhone);
      countOpen(items);
      setStore({ ...anomalies, ...anomalyActions(anomalies) });
    });
  }, [isPhone]);
  if (!store) return null;
  return (
    <AnomaliesContext.Provider value={store}>
      {isPhone ? <AnomaliesPhone /> : <AnomaliesDesktop />}
    </AnomaliesContext.Provider>
  );
};
