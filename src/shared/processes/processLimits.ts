// The numbers of RF-PN-13 as Ferrebress passes them to the BPMN module (ADR-0051 §7): size, elements and total room
// come from the security configuration file, never from param; the earlier versions kept are the business parameter
// diagramVersions of «Parámetros». clampBpmnLimits cuts all four to the module's bounds, so a value out of range
// (a version count of 80 saved in Administración) never reaches the reader nor the server.
import { clampBpmnLimits } from "@modules/bpmn/shared/bpmnLimits";
import type { BpmnLimits } from "@modules/bpmn/shared/types";
import type { ParamId } from "../admin/types";
import { securityLimits } from "../security/securityLimits";

export const versionsKeptParam = "diagramVersions" satisfies ParamId;

export const processLimits = (versionsKept: number): BpmnLimits =>
  clampBpmnLimits({
    maxBytes: securityLimits.diagramBytes,
    maxElements: securityLimits.diagramElements,
    maxTotalBytes: securityLimits.diagramsTotalBytes,
    maxDiagrams: securityLimits.diagramsMax,
    versionsKept,
  });
