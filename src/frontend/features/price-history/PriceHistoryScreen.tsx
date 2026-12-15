// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { useViewport } from "@lib/ui/index";
import { getHistoryData } from "./api";
import { createHistory } from "./createHistory";
import { HistoryContext, type HistoryStore } from "./HistoryContext";
import { historyActions } from "./historyActions";
import { HistoryDesktop } from "./components/HistoryDesktop";
import { HistoryPhone } from "./components/HistoryPhone";
import { HistorySupplierPicker } from "./components/HistorySupplierPicker";

// Historial de precios: how a supplier's prices changed, import by import.
export const PriceHistoryScreen = (): JSX.Element | null => {
  const [history, setHistory] = useState<HistoryStore | null>(null);
  const wanted = useLocation().query["imp"] ?? null;
  const isPhone = useViewport().isPhone.value;
  // A layout effect: opened from Planillas, the import is in place before the View Transition
  // captures the screen, so the tapped one can fly to it.
  useLayoutEffect(() => {
    void getHistoryData().then((data) => {
      const store = createHistory(data, wanted);
      setHistory({ ...store, ...historyActions(store) });
    });
  }, []);
  if (!history) return null;
  return (
    <HistoryContext.Provider value={history}>
      {isPhone ? <HistoryPhone /> : <HistoryDesktop />}
      <HistorySupplierPicker />
    </HistoryContext.Provider>
  );
};
