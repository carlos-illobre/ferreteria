// CU-13: the screen's store, read by any of its pieces.
import { useStore } from "@lib/store/useStore";
import { ReceiveContext, type ReceiveStore } from "./ReceiveContext";

export const useReceive = (): ReceiveStore => useStore(ReceiveContext);
