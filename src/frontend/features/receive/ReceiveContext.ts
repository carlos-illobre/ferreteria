import { createContext } from "preact";
import type { Receive } from "./createReceive";
import type { ReceiveActions } from "./receiveActions";

export type ReceiveStore = Receive & ReceiveActions;

// The delivery note being received and what can be done with it (read it with useReceive).
export const ReceiveContext = createContext<ReceiveStore | null>(null);
