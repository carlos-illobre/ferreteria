// What the reader gathers from a file's model part before joining it with the drawing (ADR-0051 §2): each element
// with the id it has in the file, and what was converted, dropped or not drawable.
import type { XmlElement } from "./parseXml";
import type { NodeKind } from "./types";

export interface ReadNode {
  id: string;
  kind: NodeKind;
  name: string;
}

export interface ReadFlow {
  id: string;
  source: string;
  target: string;
  name: string;
}

export interface ReadNamed {
  id: string;
  name: string;
}

export interface ReadParticipant extends ReadNamed {
  processRef: string;
}

export interface ReadParts {
  processIds: string[];
  nodes: ReadNode[];
  flows: ReadFlow[];
  annotations: { id: string; text: string }[];
  associations: { id: string; source: string; target: string }[];
  lanes: ReadNamed[];
  participants: ReadParticipant[];
  diagrams: XmlElement[];
  unsupported: Map<string, number>;
  converted: number;
  hasForeign: boolean;
  hasNestedLanes: boolean;
}

export const emptyParts = (hasForeign: boolean): ReadParts => ({
  processIds: [],
  nodes: [],
  flows: [],
  annotations: [],
  associations: [],
  lanes: [],
  participants: [],
  diagrams: [],
  unsupported: new Map(),
  converted: 0,
  hasForeign,
  hasNestedLanes: false,
});
