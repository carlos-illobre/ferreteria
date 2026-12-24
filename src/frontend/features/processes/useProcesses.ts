// CU-22: the store of Procesos, inside its screen.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { ProcessesContext, type ProcessesStore } from "./ProcessesContext";

export const useProcesses = (): ProcessesStore => useStore(ProcessesContext);
