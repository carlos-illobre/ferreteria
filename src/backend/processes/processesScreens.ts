// What Procesos reads (CU-22 RF-PN-01, RF-PN-07, ADR-0051 §4): the list without XML, one diagram with its XML, its
// earlier versions and one of them, each with who changed it and when, as the screen says it (whenText).
import type { Context } from "hono";
import * as v from "valibot";
import type { AppEnv } from "@backend/app/appEnv";
import { whenText } from "@backend/app/whenText";
import type { DiagramSummary } from "@modules/bpmn/server/diagramSummary";
import { listDiagrams } from "@modules/bpmn/server/listDiagrams";
import { listVersions, type DiagramVersionSummary } from "@modules/bpmn/server/listVersions";
import { readDiagram } from "@modules/bpmn/server/readDiagram";
import { readVersion } from "@modules/bpmn/server/readVersion";
import { ApiError } from "@modules/request-guard/server/apiError";
import { versionPathSchema } from "@shared/processes/schemas";
import type {
  DiagramData,
  DiagramRow,
  ProcessesData,
  VersionData,
  VersionRow,
  VersionsData,
} from "@shared/processes/types";
import { peopleNames } from "@backend/app/peopleNames";
import { bpmnDb } from "./processWrite";

type Named = (id: string) => string;

const rowOf = (c: Context<AppEnv>, nameOf: Named, diagram: DiagramSummary): DiagramRow => ({
  id: diagram.id,
  name: diagram.name,
  description: diagram.description,
  version: diagram.version,
  xmlBytes: diagram.xmlBytes,
  elements: diagram.elements,
  updatedBy: nameOf(diagram.updatedBy),
  updatedWhen: whenText(new Date(diagram.updatedAt), c.var.clock()),
});

const versionRowOf = (c: Context<AppEnv>, nameOf: Named, version: DiagramVersionSummary): VersionRow => ({
  version: version.version,
  xmlBytes: version.xmlBytes,
  savedBy: nameOf(version.savedBy),
  savedWhen: whenText(new Date(version.savedAt), c.var.clock()),
});

export const processesList = async (c: Context<AppEnv>): Promise<ProcessesData> => {
  const diagrams = await listDiagrams(bpmnDb(c));
  const nameOf = await peopleNames(c.var.db, [...new Set(diagrams.map(({ updatedBy }) => updatedBy))]);
  return { diagrams: diagrams.map((diagram) => rowOf(c, nameOf, diagram)) };
};

export const diagramOf = async (c: Context<AppEnv>, id: string): Promise<DiagramData> => {
  const diagram = await readDiagram(bpmnDb(c), id);
  const nameOf = await peopleNames(c.var.db, [diagram.updatedBy]);
  return { diagram: { ...rowOf(c, nameOf, diagram), xml: diagram.xml } };
};

export const versionsOf = async (c: Context<AppEnv>, id: string): Promise<VersionsData> => {
  const versions = await listVersions(bpmnDb(c), id);
  const nameOf = await peopleNames(c.var.db, [...new Set(versions.map(({ savedBy }) => savedBy))]);
  return { versions: versions.map((version) => versionRowOf(c, nameOf, version)) };
};

export const versionOf = async (c: Context<AppEnv>): Promise<VersionData> => {
  const path = v.safeParse(versionPathSchema, c.req.param());
  if (!path.success) throw new ApiError(400, "invalid_version", "The version must be a number.");
  const version = await readVersion(bpmnDb(c), path.output);
  const nameOf = await peopleNames(c.var.db, [version.savedBy]);
  return { version: { ...versionRowOf(c, nameOf, version), xml: version.xml } };
};
