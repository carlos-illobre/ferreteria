// The invented diagrams of Procesos (CU-22) for `pnpm dev:full` and the end-to-end tests: two of the BPMN module's
// test files, one with a participant and its lanes and one with a gateway, made by the first two common users.
import type { Kysely, Transaction } from "kysely";
import { createDiagramFromXml } from "@modules/bpmn/server/createDiagramFromXml";
import { goodFiles } from "@modules/bpmn/shared/fileFixtures";
import type { BpmnTables } from "@modules/bpmn/server/tables";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { processLimits } from "@shared/processes/processLimits";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const diagrams = [
  {
    id: "00000000-0000-7000-8000-000000002401",
    draft: { name: "Recepción de mercadería", description: "Del remito al stock, con quién hace cada paso" },
    source: goodFiles["participant-lanes.bpmn"] as string,
    hoursAgo: 3,
  },
  {
    id: "00000000-0000-7000-8000-000000002402",
    draft: { name: "Venta en el mostrador", description: "" },
    source: goodFiles["exclusive-gateway.bpmn"] as string,
    hoursAgo: 30,
  },
];

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const limits = processLimits(paramCatalog.diagramVersions.initial);
  for (const [index, { hoursAgo, ...diagram }] of diagrams.entries()) {
    const write = {
      db: db as unknown as Transaction<BpmnTables>,
      limits,
      exporter: "Ferrebress",
      userId: commonIds.users[index] as string,
      now: new Date(clock.getTime() - hoursAgo * 60 * 60 * 1000).toISOString(),
    };
    await createDiagramFromXml(write, diagram);
  }
};
