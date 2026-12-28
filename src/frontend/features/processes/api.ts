// CU-22 RF-PN-01 RF-PN-06 to RF-PN-09: Procesos against the backend (ADR-0051 §4); mocks/api.ts has the same exports.
// The server checks every permission and every file again: what is sent from here is never trusted there. A diagram
// someone else deleted meanwhile reads as null (404 diagram_not_found); a save sends the BPMN file as it is, with
// its own type, and the same key when «Reintentar» sends it again (ADR-0028 §6).
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { HttpError } from "@lib/http/HttpError";
import { http } from "@lib/http/http";
import type {
  DeleteDiagram,
  DiagramData,
  DiagramRefAnswer,
  NewDiagram,
  ProcessesData,
  RenameDiagram,
  RestoreDiagram,
  SavedAnswer,
  VersionData,
  VersionsData,
} from "@shared/processes/types";
import type { HeardChange, SaveTarget } from "./processesTypes";

const base = "/api/processes";
const bpmnType = "application/vnd.bpmn+xml";

// A diagram (or one of its versions) that is no longer there.
const orGone = async <T>(read: Promise<T>): Promise<T | null> => {
  try {
    return await read;
  } catch (error) {
    if (error instanceof HttpError && error.code === "diagram_not_found") return null;
    throw error;
  }
};

const part = (text: string): string => encodeURIComponent(text);

export const getProcessesData = (): Promise<ProcessesData> => http.get(`${base}/list`);

export const getDiagram = (id: string): Promise<DiagramData | null> =>
  orGone(http.get<DiagramData>(`${base}/diagram/${part(id)}`));

export const listVersions = (id: string): Promise<VersionsData> => http.get(`${base}/versions/${part(id)}`);

export const getVersion = (id: string, version: number): Promise<VersionData | null> =>
  orGone(http.get<VersionData>(`${base}/version/${part(id)}/${version}`));

export const createDiagram = (draft: NewDiagram): Promise<DiagramRefAnswer> =>
  http.post(`${base}/create`, draft);

export const renameDiagram = (ask: RenameDiagram): Promise<DiagramRefAnswer> =>
  http.post(`${base}/rename`, ask);

const saveQuery = (target: SaveTarget): string =>
  new URLSearchParams(
    Object.entries(target).map(([key, value]): [string, string] => [key, String(value)]),
  ).toString();

// RF-PN-06 RF-PN-08: over the version it opened, or as a copy («Guardar el mío como copia»).
export const saveDiagram = (target: SaveTarget, xml: string, key?: string): Promise<SavedAnswer> =>
  http.upload(`${base}/save?${saveQuery(target)}`, new Blob([xml], { type: bpmnType }), key);

export const restoreDiagram = (ask: RestoreDiagram): Promise<SavedAnswer> =>
  http.post(`${base}/restore`, ask);

// RF-PN-09: sent once «Deshacer» is no longer offered (sendWithUndo).
export const deleteDiagram = (ref: DeleteDiagram, key?: string): Promise<{ id: string }> =>
  http.post(`${base}/delete`, ref, key);

// RF-PN-08: a diagram was created, saved, renamed, set back or deleted (processesChanged), and who did it; the store
// reads the list to know what. Only while the screen is visible (ADR-0030).
// null: something may have changed while the channel was cut.
export const listenDiagramChanges = (listener: (heard: HeardChange | null) => void): (() => void) =>
  listenServerEvent<HeardChange>("processesChanged", listener, { onMissed: () => listener(null) });
