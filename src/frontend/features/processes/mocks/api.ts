// CU-22: the mock backend of Procesos (ADR-0046), answered in memory for pnpm dev, the previews, the visual tests and
// the store's tests. The diagrams are processesMockData's; this tab's «mock-processes» set to «empty» starts with none
// (the invitation to draw the first), to «full» refuses one more (S6 SRV-2) and to «unreadable» brings a drawing the
// device cannot read (S6 UI-3); «changed» makes a rename find it renamed by someone else (S6 SRV-6). Each answer is what the server answers (ADR-0051 §4), refusals included.
import { securityLimits } from "@shared/security/securityLimits";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { HttpError } from "@lib/http/HttpError";
import { mockDelay } from "@lib/dev/mockDelay";
import { emptyModel } from "@modules/bpmn/shared/emptyModel";
import { writeBpmn } from "@modules/bpmn/shared/writeBpmn";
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
import type { CopyTarget, HeardChange, SaveTarget } from "../processesTypes";
import { type MockDiagram, mockDiagrams } from "./processesMockData";

const diagrams: MockDiagram[] = sessionValue.read("mock-processes") === "empty" ? [] : mockDiagrams();
const listeners = new Set<(heard: HeardChange) => void>();
const done = new Set<string>();

const refusal = (status: number, code: string, message: string): HttpError =>
  new HttpError({ kind: "saveFailed", status, code, message });

const find = (id: string): MockDiagram | undefined => diagrams.find(({ row }) => row.id === id);

const isTaken = (name: string, id?: string): boolean =>
  diagrams.some(({ row }) => row.id !== id && row.name.toLowerCase() === name.trim().toLowerCase());

// Each scenario happens once per page.
const once = (key: string): boolean => !done.has(key) && Boolean(done.add(key));

const now = "Hoy, 10:00";

// RF-PN-08: someone else saves or deletes a diagram a moment after it opens, and the screen hears it.
const otherSaves = async (diagram: MockDiagram): Promise<void> => {
  await mockDelay(1500);
  diagram.xml = diagram.xml.replace('name="Mandar el pedido"', 'name="Mandar el pedido por correo"');
  Object.assign(diagram.row, {
    version: diagram.row.version + 1,
    updatedBy: "Usuario de prueba B",
    updatedWhen: now,
  });
  listeners.forEach((listener) => listener({ id: diagram.row.id, by: "Usuario de prueba B" }));
};

const otherDeletes = async (diagram: MockDiagram): Promise<void> => {
  await mockDelay(1500);
  diagrams.splice(diagrams.indexOf(diagram), 1);
  listeners.forEach((listener) => listener({ id: diagram.row.id, by: "Usuario de prueba C" }));
};

const others: Record<string, (diagram: MockDiagram) => Promise<void>> = {
  order: otherSaves,
  giveBack: otherDeletes,
};

export const getProcessesData = async (): Promise<ProcessesData> =>
  mockDelay(200, { diagrams: diagrams.map(({ row }) => ({ ...row })) });

export const getDiagram = async (id: string): Promise<DiagramData | null> => {
  const diagram = find(id);
  if (!diagram) return mockDelay(200, null);
  const other = others[id];
  if (other && once(`other-${id}`)) void other(diagram);
  // S6 UI-3: with «mock-processes» set to «unreadable», «Recepción de mercadería» comes with a drawing no one can read.
  const isUnreadable = id === "receive" && sessionValue.read("mock-processes") === "unreadable";
  const xml = isUnreadable ? diagram.xml.replace(/height="\d+"/, 'height="Infinity"') : diagram.xml;
  return mockDelay(200, { diagram: { ...diagram.row, xml } });
};

export const listVersions = async (id: string): Promise<VersionsData> =>
  mockDelay(300, {
    versions: (find(id)?.versions ?? []).map(({ version, xmlBytes, savedWhen, savedBy }) => ({
      version,
      xmlBytes,
      savedWhen,
      savedBy,
    })),
  });

export const getVersion = async (id: string, version: number): Promise<VersionData | null> => {
  const found = find(id)?.versions.find((one) => one.version === version);
  return mockDelay(200, found ? { version: found } : null);
};

export const createDiagram = async (draft: NewDiagram): Promise<DiagramRefAnswer> => {
  await mockDelay(400);
  if (diagrams.length >= securityLimits.diagramsMax || sessionValue.read("mock-processes") === "full")
    throw refusal(409, "too_many_diagrams", "There are as many diagrams as allowed.");
  if (isTaken(draft.name)) throw refusal(409, "diagram_name_taken", "Ya hay un diagrama con ese nombre.");
  const id = `new-${diagrams.length + 1}`;
  const row = {
    id,
    ...draft,
    version: 1,
    xmlBytes: 0,
    elements: 1,
    updatedBy: "Usuario de prueba",
    updatedWhen: now,
  };
  diagrams.unshift({ row, xml: writeBpmn(emptyModel(), "Ferrebress"), versions: [] });
  return { id, version: 1 };
};

// As the server (S6 SRV-6): only over the name and description read, and the drawing's version stays.
export const renameDiagram = async ({
  id,
  version,
  name,
  description,
  read,
}: RenameDiagram): Promise<DiagramRefAnswer> => {
  await mockDelay(400);
  if (isTaken(name, id)) throw refusal(409, "diagram_name_taken", "Ya hay un diagrama con ese nombre.");
  const row = find(id)?.row;
  if (!row) throw refusal(404, "diagram_not_found", "The diagram is not there.");
  // With «mock-processes» set to «changed», someone else renamed it first (S6 SRV-6).
  const isChanged = sessionValue.read("mock-processes") === "changed";
  const isAsRead =
    !isChanged && row.version === version && row.name === read.name && row.description === read.description;
  if (!isAsRead) throw refusal(409, "diagram_changed", "The diagram changed.");
  Object.assign(row, { name, description, updatedBy: "Usuario de prueba", updatedWhen: now });
  return { id, version };
};

// «(copia)», or «(copia 2)» when that one is taken.
const copyName = (name: string): string => {
  const free = (n: number): string => (n === 1 ? `${name} (copia)` : `${name} (copia ${n})`);
  let n = 1;
  while (isTaken(free(n))) n += 1;
  return free(n);
};

// As the server (S6 SRV-10): named after the stored diagram, or, deleted meanwhile, after the name on screen.
const saveCopy = (target: CopyTarget, xml: string): SavedAnswer => {
  const source = find(target.copyOf)?.row;
  if (!source && target.name === undefined)
    throw refusal(404, "diagram_not_found", "The diagram is not there.");
  if (diagrams.length >= securityLimits.diagramsMax || sessionValue.read("mock-processes") === "full")
    throw refusal(409, "too_many_diagrams", "There are as many diagrams as allowed.");
  const named = source ?? { name: target.name ?? "", description: target.description ?? "" };
  const id = `copy-${diagrams.length + 1}`;
  const row = {
    xmlBytes: 0,
    elements: 1,
    description: named.description,
    id,
    name: copyName(named.name),
    version: 1,
    updatedBy: "Usuario de prueba",
    updatedWhen: now,
  };
  diagrams.unshift({ row, xml, versions: [] });
  return { id, version: 1, name: row.name, notices: [] };
};

// RF-PN-06 RF-PN-08 RF-PN-13: «Venta en el mostrador» was saved by someone else since it opened, «Cierre de caja»
// does not reach the server the first time and «Inventario de fin de año» finds the room full.
const refuseSave = (diagram: MockDiagram, version: number): void => {
  const { id } = diagram.row;
  if (id === "sale" && once("sale-changed"))
    Object.assign(diagram.row, { version: diagram.row.version + 1, updatedBy: "Usuario de prueba B" });
  if (version !== diagram.row.version) throw refusal(409, "diagram_changed", "The diagram changed.");
  if (id === "close" && once("close-offline"))
    throw new HttpError({ kind: "offline", status: 0, code: null, message: "offline" });
  if (id === "count") throw refusal(409, "diagrams_space_full", "The room for diagrams is full.");
};

// The current one goes to the earlier versions.
const keepCurrent = (diagram: MockDiagram, xml: string): void => {
  const { version, updatedBy, updatedWhen } = diagram.row;
  diagram.versions.unshift({
    version,
    xmlBytes: 0,
    savedBy: updatedBy,
    savedWhen: updatedWhen,
    xml: diagram.xml,
  });
  diagram.xml = xml;
  Object.assign(diagram.row, { version: version + 1, updatedBy: "Usuario de prueba", updatedWhen: now });
};

export const saveDiagram = async (target: SaveTarget, xml: string): Promise<SavedAnswer> => {
  await mockDelay(600);
  if ("copyOf" in target) return saveCopy(target, xml);
  const { id } = target;
  const diagram = find(id);
  if (!diagram) throw refusal(404, "diagram_not_found", "The diagram is not there.");
  refuseSave(diagram, target.version);
  keepCurrent(diagram, xml);
  return { id, version: diagram.row.version, name: diagram.row.name, notices: [] };
};

export const restoreDiagram = async ({ id, from }: RestoreDiagram): Promise<SavedAnswer> => {
  await mockDelay(500);
  const diagram = find(id);
  const earlier = diagram?.versions.find(({ version }) => version === from);
  if (!diagram || !earlier) throw refusal(404, "diagram_not_found", "The diagram is not there.");
  keepCurrent(diagram, earlier.xml);
  return { id, version: diagram.row.version, name: diagram.row.name, notices: [] };
};

// RF-PN-09: with its versions.
// As the server (S6 SRV-6): only the diagram as it was read.
export const deleteDiagram = async ({ id, version, read }: DeleteDiagram): Promise<{ id: string }> => {
  await mockDelay(400);
  const diagram = find(id);
  if (!diagram) return { id };
  const { row } = diagram;
  const isAsRead = row.version === version && row.name === read.name && row.description === read.description;
  if (!isAsRead || sessionValue.read("mock-processes") === "changed")
    throw refusal(409, "diagram_changed", "The diagram changed.");
  diagrams.splice(diagrams.indexOf(diagram), 1);
  return { id };
};

// RF-PN-08: the server's processesChanged, with the diagram and who.
export const listenDiagramChanges = (listener: (heard: HeardChange | null) => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
