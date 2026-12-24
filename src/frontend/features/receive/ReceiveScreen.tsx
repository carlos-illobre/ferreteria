// CU-13 CU-18 RF-GE-07 RF-GE-08 RF-CO-02 RF-CO-03 RF-CO-04 RF-CO-07 RF-CO-08 RF-CO-09 RF-IN-09 ADR-0030 §2
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import { useDeviceCatalog } from "@domain/DeviceCatalog/useDeviceCatalog";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { deliveryPaper, getReceiveData, listenPhonePhoto } from "./api";
import { ReceiveDesktop } from "./components/ReceiveDesktop";
import { ReceiveLayers } from "./components/ReceiveLayers";
import { ReceivePhone } from "./components/ReceivePhone";
import { createReceive } from "./createReceive";
import { receiveActions } from "./receiveActions";
import { ReceiveContext, type ReceiveStore } from "./ReceiveContext";

// ADR-0029: the products are the device's catalog.
const loadReceive = async (): Promise<ReceiveStore> => {
  const data = await getReceiveData();
  aiSpend.value = data.spend;
  const store = createReceive({ data, paper: deliveryPaper(), products: deviceRows });
  const receive = { ...store, ...receiveActions(store) };
  // RF-GE-08: with the month's AI cap used up, it opens on the form to fill by hand.
  if (aiSpend.value === "over") receive.manual();
  return receive;
};

// While the screen is open, the linked phone's photos reach it; leaving discards what was not confirmed.
const useOpenScreen = (receive: ReceiveStore | null): void =>
  useEffect(() => {
    if (!receive) return undefined;
    const stop = listenPhonePhoto(receive.takePhoto);
    return () => {
      stop();
      receive.leave();
    };
  }, [receive]);

// Recepción: a photo of the delivery note, what was read checked against the open order, and the
// goods added to the stock.
export const ReceiveScreen = (): JSX.Element | null => {
  const receive = useLoaded(loadReceive);
  useDeviceCatalog();
  useOpenScreen(receive ?? null);
  const isPhone = useViewport().isPhone.value;
  if (!receive) return null;
  return (
    <ReceiveContext.Provider value={receive}>
      {isPhone ? <ReceivePhone /> : <ReceiveDesktop />}
      <ReceiveLayers />
    </ReceiveContext.Provider>
  );
};
