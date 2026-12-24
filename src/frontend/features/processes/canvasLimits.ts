// RF-PN-13: the numbers the device reads a drawing with (ADR-0051 §7): the security file's size and elements, cut to
// the BPMN module's bounds. The server reads every file again with its own.
import { paramCatalog } from "@shared/admin/paramCatalog";
import { processLimits } from "@shared/processes/processLimits";

export const canvasLimits = processLimits(paramCatalog.diagramVersions.initial);
