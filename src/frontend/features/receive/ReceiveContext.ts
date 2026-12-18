// CU-13
// The delivery note being received and what can be done with it (read it with useReceive).
import { createContext } from "preact";
import type { Receive } from "./createReceive";
import type { ReceiveActions } from "./receiveActions";

export type ReceiveStore = Receive & ReceiveActions;

export const ReceiveContext = createContext<ReceiveStore | null>(null);
