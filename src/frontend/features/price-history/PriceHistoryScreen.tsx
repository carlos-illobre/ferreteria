// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { getHistoryData } from "./api";
import { createHistory } from "./createHistory";
import { HistoryContext, type HistoryStore } from "./HistoryContext";
import { historyActions } from "./historyActions";
import { HistoryDesktop } from "./components/HistoryDesktop";
import { HistoryPhone } from "./components/HistoryPhone";

// Opened from Planillas (?imp=e11), that import.
const loadHistory = async (wanted: string | null): Promise<HistoryStore> => {
  const store = createHistory(await getHistoryData(wanted), wanted);
  return { ...store, ...historyActions(store) };
};

// Historial de precios: how a supplier's prices changed, import by import.
export const PriceHistoryScreen = (): JSX.Element | null => {
  const wanted = useLocation().query["imp"] ?? null;
  const history = useLoaded(() => loadHistory(wanted), [], { isBeforePaint: true });
  const isPhone = useViewport().isPhone.value;
  if (!history) return null;
  return (
    <HistoryContext.Provider value={history}>
      {isPhone ? <HistoryPhone /> : <HistoryDesktop />}
    </HistoryContext.Provider>
  );
};
