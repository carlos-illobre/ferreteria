// The kinds every host gets without writing them (ADR-0052 §4 to §6, RF-AN-05, RF-AN-07, RF-AU-11), seen and
// reviewed with the host's own permissions: errors for the unexpected ones, security for the suspicious requests and
// the flood of reports. Their titles and texts are plain English: the host draws each kind with its own words.
import * as v from "valibot";
import { declareKind } from "./declareKind";
import { errorFrameSchema } from "./screenErrorSchema";
import type { AnomalyKindDeclaration } from "./types";

export const genericKindIds = {
  serverError: "serverError",
  screenError: "screenError",
  suspiciousRequest: "suspiciousRequest",
  reportFlood: "reportFlood",
} as const;

// The key of «Other screen errors»: where the new screen errors of a day go past the limit. Never a signature's
// (those are 16 hexadecimal characters).
export const otherScreenErrorsKey = "other";

export const serverErrorData = v.object({
  where: v.string(),
  name: v.string(),
  message: v.string(),
  frames: v.array(v.object({ file: v.string(), fn: v.string() })),
  version: v.string(),
  status: v.number(),
});

export const screenErrorData = v.object({
  name: v.string(),
  message: v.string(),
  screen: v.string(),
  frames: v.array(errorFrameSchema),
  version: v.string(),
  cause: v.picklist(["error", "rejection"]),
});

export const suspiciousRequestData = v.object({
  // times: how many of each.
  requests: v.array(v.object({ where: v.string(), code: v.string(), times: v.number() })),
  // How many did not fit in the list, and whether more came than a limit an hour lets write.
  others: v.optional(v.number(), 0),
  isCapped: v.optional(v.boolean(), false),
});

export const reportFloodData = v.object({});

export interface GenericPermissions {
  errors: string;
  security: string;
}

export const genericKinds = ({ errors, security }: GenericPermissions): AnomalyKindDeclaration[] => [
  declareKind({
    id: genericKindIds.serverError,
    data: serverErrorData,
    seeWith: errors,
    reviewWith: errors,
    title: "Unexpected server error",
    text: ({ where, name, message }) => `${where}: ${name}: ${message}`,
    repeat: "count",
    isPrunedOnceReviewed: true,
  }),
  declareKind({
    id: genericKindIds.screenError,
    data: screenErrorData,
    seeWith: errors,
    reviewWith: errors,
    title: "Unexpected screen error",
    text: ({ screen, name, message }) => `${screen}: ${name}: ${message}`,
    repeat: "count",
    isPrunedOnceReviewed: true,
  }),
  declareKind({
    id: genericKindIds.suspiciousRequest,
    data: suspiciousRequestData,
    seeWith: security,
    reviewWith: security,
    title: "Request the screens never make",
    text: ({ requests }) => requests.map(({ where, code }) => `${where} (${code})`).join(", "),
    repeat: "count",
  }),
  declareKind({
    id: genericKindIds.reportFlood,
    data: reportFloodData,
    seeWith: security,
    reviewWith: security,
    title: "Too many error reports from one account",
    text: () => "Its error reports went past the limit per hour",
    repeat: "count",
  }),
];
