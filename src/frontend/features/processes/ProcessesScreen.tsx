// CU-22 RF-PN-01 RF-PN-05 RF-PN-08 RF-PN-16 RF-PN-17: Procesos (P-24): the diagrams of the business's processes, to see,
// draw and change with the standard BPMN 2.0 shapes, on the computer and the phone. Someone else's save or deletion
// of the open one shows at once; what was not saved comes back after «Actualizar» (RF-GE-04).
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { getProcessesData, listenDiagramChanges } from "./api";
import { DiagramForm } from "./components/DiagramForm";
import { EditDialogs } from "./components/EditDialogs";
import { ProcessesDesktop } from "./components/ProcessesDesktop";
import { ProcessesPhone } from "./components/ProcessesPhone";
import { VersionsDialog } from "./components/VersionsDialog";
import { createProcesses } from "./createProcesses";
import { diagramActions } from "./diagramActions";
import { keepDrawing, recoverDrawing } from "./keptDrawing";
import { processActions } from "./processActions";
import { ProcessesContext, type ProcessesStore } from "./ProcessesContext";
import { saveActions } from "./saveActions";

const loadProcesses = async (isPhone: boolean): Promise<ProcessesStore> => {
  const processes = createProcesses(await getProcessesData(), isPhone);
  const store = {
    ...processes,
    ...processActions(processes),
    ...saveActions(processes),
    ...diagramActions(processes),
  };
  const first = processes.openId.value;
  const isRecovered = await recoverDrawing(store);
  if (!isRecovered && first) await store.open(first);
  return store;
};

export const ProcessesScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const store = useLoaded(() => loadProcesses(isPhone), [isPhone]);
  useEffect(() => (store ? listenDiagramChanges((heard) => void store.hear(heard)) : undefined), [store]);
  useEffect(() => (store ? keepDrawing(store) : undefined), [store]);
  if (!store) return null;
  return (
    <ProcessesContext.Provider value={store}>
      {isPhone ? <ProcessesPhone /> : <ProcessesDesktop />}
      <DiagramForm />
      <VersionsDialog />
      <EditDialogs />
    </ProcessesContext.Provider>
  );
};
