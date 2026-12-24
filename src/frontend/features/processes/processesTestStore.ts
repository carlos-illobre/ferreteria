// Tests only: the store of Procesos loaded from the mocks, answered at once, with a canvas that records what is
// asked of it (ADR-0046 «Stores del frontend»).
import { afterEach, vi } from "vitest";
import type { BpmnCanvasApi } from "@modules/bpmn/client/useCanvasApi";
import { emptyModel } from "@modules/bpmn/shared/emptyModel";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import type { DiagramRow } from "@shared/processes/types";
import * as api from "./api";
import { createProcesses } from "./createProcesses";
import { diagramActions } from "./diagramActions";
import { processActions } from "./processActions";
import type { ProcessesStore } from "./ProcessesContext";
import { saveActions } from "./saveActions";

export const loaded = async (isPhone = false): Promise<ProcessesStore> => {
  const processes = createProcesses(await api.getProcessesData(), isPhone);
  return {
    ...processes,
    ...processActions(processes),
    ...saveActions(processes),
    ...diagramActions(processes),
  };
};

export const fakeCanvas = (): BpmnCanvasApi => ({
  undo: vi.fn(),
  redo: vi.fn(),
  canUndo: () => true,
  canRedo: () => false,
  zoom: vi.fn(),
  fit: vi.fn(),
  startCreate: vi.fn(),
  addLane: vi.fn(),
  load: vi.fn(),
  exportSvg: vi.fn(),
  exportPng: vi.fn(),
});

// A diagram open in the editor, with a change on screen.
export const editing = async (id: string): Promise<ProcessesStore> => {
  const store = await loaded();
  await store.open(id);
  store.canvas.current = fakeCanvas();
  store.startEdit();
  store.changed(emptyModel());
  return store;
};

export const rowOf = (store: ProcessesStore, id: string): DiagramRow => {
  const row = store.diagrams.value.find((one) => one.id === id);
  if (!row) throw new Error(`no diagram ${id}`);
  return row;
};

// Someone else deletes it, as the server would take it: at its version, with its name and description.
export const deletedByOther = async (id: string): Promise<void> => {
  const diagram = (await api.getDiagram(id))?.diagram;
  if (!diagram) return;
  const { version, name, description } = diagram;
  await api.deleteDiagram({ id, version, read: { name, description } });
};

export const names = (store: ProcessesStore): string[] => store.diagrams.value.map(({ name }) => name);

// Each test file of the store calls it once, after vi.mock("./mocks/api", { spy: true }) and the mock delay
// answered at once.
export const resetEachTest = (): void => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    toastList.value = [];
    waitingSends.clear();
  });
};
