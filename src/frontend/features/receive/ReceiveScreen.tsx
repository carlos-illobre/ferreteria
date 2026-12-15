// CU-13 RF-CO-02 RF-CO-03 RF-CO-04 RF-CO-07 RF-CO-08 RF-CO-09 RF-IN-09
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { getReceiveData } from "./api";
import { ReceiveDesktop } from "./components/ReceiveDesktop";
import { ReceiveLayers } from "./components/ReceiveLayers";
import { ReceivePhone } from "./components/ReceivePhone";
import { createReceive } from "./createReceive";
import { receiveActions } from "./receiveActions";
import { ReceiveContext, type ReceiveStore } from "./ReceiveContext";

// Recepción: a photo of the delivery note, what was read checked against the open order, and the
// goods added to the stock.
export const ReceiveScreen = (): JSX.Element | null => {
  const [receive, setReceive] = useState<ReceiveStore | null>(null);
  const isPhone = useViewport().isPhone.value;
  useEffect(() => {
    void getReceiveData().then((data) => {
      const store = createReceive(data);
      const full = { ...store, ...receiveActions(store) };
      setReceive(full);
      // The mockup's «Leyendo la foto» case goes on to what was read by itself.
      if (data.firstCase === "reading") void full.read();
    });
  }, []);
  if (!receive) return null;
  return (
    <ReceiveContext.Provider value={receive}>
      {isPhone ? <ReceivePhone /> : <ReceiveDesktop />}
      <ReceiveLayers />
    </ReceiveContext.Provider>
  );
};
