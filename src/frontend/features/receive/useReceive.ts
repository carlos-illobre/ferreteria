import { useStore } from "@lib/store/useStore";
import { ReceiveContext, type ReceiveStore } from "./ReceiveContext";

export const useReceive = (): ReceiveStore => useStore(ReceiveContext);
