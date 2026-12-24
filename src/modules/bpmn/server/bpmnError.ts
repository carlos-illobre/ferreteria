// A refusal of the module's server (ADR-0051 §4): the HTTP status and the body the host answers with, { code, message }
// and, for a file, the limit passed or the elements the editor does not draw. message is plain English for logs; the
// host shows its own words for the code.
import type { BpmnRefusal, BpmnRefusalCode, UnsupportedElement } from "../shared/types";

export type BpmnStatus = 400 | 404 | 409 | 413;

export type BpmnErrorCode =
  | BpmnRefusalCode
  | "diagram_changed"
  | "diagram_name_taken"
  | "diagrams_space_full"
  | "too_many_diagrams"
  | "diagram_not_found";

export interface BpmnErrorBody {
  code: BpmnErrorCode;
  message: string;
  limit?: number;
  elements?: UnsupportedElement[];
}

// What passes a limit of RF-PN-13 is too large (413); any other refusal of a file is a bad request (400).
const tooLarge = new Set<BpmnErrorCode>(["diagram_too_large", "too_many_elements"]);

export class BpmnError extends Error {
  constructor(
    readonly status: BpmnStatus,
    readonly refusal: BpmnErrorBody,
  ) {
    super(refusal.message);
  }

  static ofFile(refusal: BpmnRefusal): BpmnError {
    return new BpmnError(tooLarge.has(refusal.code) ? 413 : 400, refusal);
  }
}
