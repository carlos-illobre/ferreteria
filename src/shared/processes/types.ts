// What Procesos (P-24, CU-22, ADR-0051 §4) exchanges with the server: the list, a diagram, its versions and what a
// save answers. Who changed something is a person's name, also of an account no longer authorized; when, as the
// screen says it («Ayer, 17:25»).
import type { InferOutput } from "valibot";
import type { BpmnNotice } from "@modules/bpmn/shared/types";
import type {
  deleteDiagramSchema,
  newDiagramSchema,
  renameDiagramSchema,
  restoreDiagramSchema,
} from "./schemas";

export interface DiagramRow {
  id: string;
  name: string;
  description: string;
  version: number;
  xmlBytes: number;
  elements: number;
  updatedBy: string;
  updatedWhen: string;
}

// GET /api/processes/list.
export interface ProcessesData {
  diagrams: DiagramRow[];
}

// GET /api/processes/diagram/:id: one, with its XML as writeBpmn wrote it.
export interface DiagramData {
  diagram: DiagramRow & { xml: string };
}

export interface VersionRow {
  version: number;
  xmlBytes: number;
  savedBy: string;
  savedWhen: string;
}

// GET /api/processes/versions/:id: the earlier ones, newest first.
export interface VersionsData {
  versions: VersionRow[];
}

// GET /api/processes/version/:id/:version.
export interface VersionData {
  version: VersionRow & { xml: string };
}

// POST /save and POST /restore: the version now stored (a copy starts at 1, with its own id and name) and what the
// read changed (RF-PN-11).
export interface SavedAnswer {
  id: string;
  version: number;
  name: string;
  notices: BpmnNotice[];
}

// POST /create and POST /rename: the diagram and its version.
export interface DiagramRefAnswer {
  id: string;
  version: number;
}

export type NewDiagram = InferOutput<typeof newDiagramSchema>;
export type RenameDiagram = InferOutput<typeof renameDiagramSchema>;
export type RestoreDiagram = InferOutput<typeof restoreDiagramSchema>;
export type DeleteDiagram = InferOutput<typeof deleteDiagramSchema>;
