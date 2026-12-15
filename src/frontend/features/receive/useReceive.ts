import { useContext } from "preact/hooks";
import { ReceiveContext, type ReceiveStore } from "./ReceiveContext";

export const useReceive = (): ReceiveStore => useContext(ReceiveContext) as ReceiveStore;
