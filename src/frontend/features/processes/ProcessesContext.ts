// CU-22: the store of Procesos and its actions, for every part of the screen.
import { createContext } from "preact";
import type { Processes } from "./createProcesses";
import type { DiagramActions } from "./diagramActions";
import type { ProcessActions } from "./processActions";
import type { SaveActions } from "./saveActions";

export type ProcessesStore = Processes & ProcessActions & SaveActions & DiagramActions;

export const ProcessesContext = createContext<ProcessesStore | null>(null);
