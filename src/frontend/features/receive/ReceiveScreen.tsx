// CU-13 CU-18 RF-GE-08 RF-CO-02 RF-CO-03 RF-CO-04 RF-CO-07 RF-CO-08 RF-CO-09 RF-IN-09
import type { JSX } from "preact";
import { useLoaded } from "@lib/store/useLoaded";
import { useViewport } from "@lib/ui/index";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { getReceiveData } from "./api";
import { ReceiveDesktop } from "./components/ReceiveDesktop";
import { ReceiveLayers } from "./components/ReceiveLayers";
import { ReceivePhone } from "./components/ReceivePhone";
import { createReceive } from "./createReceive";
import { receiveActions } from "./receiveActions";
import { ReceiveContext, type ReceiveStore } from "./ReceiveContext";

const loadReceive = async (): Promise<ReceiveStore> => {
  const store = createReceive(await getReceiveData());
  const receive = { ...store, ...receiveActions(store) };
  // RF-GE-08: with the month's AI cap used up, it opens on the form to fill by hand.
  if (aiSpend.value === "over") receive.manual();
  return receive;
};

// Recepción: a photo of the delivery note, what was read checked against the open order, and the
// goods added to the stock.
export const ReceiveScreen = (): JSX.Element | null => {
  const receive = useLoaded(loadReceive);
  const isPhone = useViewport().isPhone.value;
  if (!receive) return null;
  return (
    <ReceiveContext.Provider value={receive}>
      {isPhone ? <ReceivePhone /> : <ReceiveDesktop />}
      <ReceiveLayers />
    </ReceiveContext.Provider>
  );
};
