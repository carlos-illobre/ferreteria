// Procesos (CU-22, RF-PN-01, RF-PN-07 to RF-PN-09, RF-PN-12, RF-PN-14; ADR-0051 §4, §8): the list, a diagram, its
// versions, and creating, saving, renaming, setting back and deleting. Each write runs the BPMN module's operation in
// one transaction (processWrite), is audited with the diagram before and after, without its XML, and tells the open
// screens once it commits.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit, auditSummary } from "@backend/app/audit";
import { newId } from "@backend/app/newId";
import { createDiagram } from "@modules/bpmn/server/createDiagram";
import { deleteDiagram } from "@modules/bpmn/server/deleteDiagram";
import { renameDiagram } from "@modules/bpmn/server/renameDiagram";
import { restoreVersion } from "@modules/bpmn/server/restoreVersion";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  deleteDiagramSchema,
  newDiagramSchema,
  renameDiagramSchema,
  restoreDiagramSchema,
} from "@shared/processes/schemas";
import { diagramOf, processesList, versionOf, versionsOf } from "./processesScreens";
import { processWrite } from "./processWrite";
import { saveDiagram } from "./saveDiagram";
import { savedAnswer } from "./savedAnswer";

const diagram = { edits: ["bpmn_diagram"] };

export const routes = new Hono<AppEnv>()
  .get("/list", allow("processes.view"), async (c) => c.json(await processesList(c)))
  .get("/diagram/:id", allow("processes.view"), async (c) => c.json(await diagramOf(c, c.req.param("id"))))
  .get("/versions/:id", allow("processes.view"), async (c) => c.json(await versionsOf(c, c.req.param("id"))))
  .get("/version/:id/:version", allow("processes.view"), async (c) => c.json(await versionOf(c)))
  .post("/create", allow("processes.edit"), audit("processes.created", diagram), async (c) => {
    const draft = await validBody(c, newDiagramSchema);
    const id = newId(c.var.clock());
    return c.json(await processWrite(c, (write) => createDiagram(write, { id, draft })));
  })
  .post("/save", allow("processes.edit"), audit("processes.saved", diagram), async (c) =>
    c.json(await saveDiagram(c)),
  )
  .post("/rename", allow("processes.edit"), audit("processes.renamed", diagram), async (c) => {
    const { id, version, read, ...draft } = await validBody(c, renameDiagramSchema);
    return c.json(await processWrite(c, (write) => renameDiagram(write, { id, version, draft, read })));
  })
  .post("/restore", allow("processes.edit"), audit("processes.restored", diagram), async (c) => {
    const asked = await validBody(c, restoreDiagramSchema);
    const answer = await processWrite(c, async (write) => {
      const restored = await restoreVersion(write, asked);
      auditSummary({ counts: { versionsRemoved: restored.versionsRemoved } });
      return savedAnswer(write, restored);
    });
    return c.json(answer);
  })
  .post("/delete", allow("processes.delete"), audit("processes.deleted", diagram), async (c) => {
    const ref = await validBody(c, deleteDiagramSchema);
    const versionsRemoved = await processWrite(c, async (write) => ({
      id: ref.id,
      versions: await deleteDiagram(write, ref),
    }));
    auditSummary({ counts: { versionsRemoved: versionsRemoved.versions } });
    return c.json({ id: ref.id });
  });
