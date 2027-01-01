// Where Ferrebress plugs in the request-guard module (ADR-0054 §2 and §4): its pieces, set up with what is
// Ferrebress's own. The one place that turns a failure into an answer (ADR-0028 §7, ADR-0046 §3): the module answers
// its ApiError and the 500; refusalOf answers the refusals of the access module, naming the missing permission
// (ADR-0047 §3), of the sign-in module (ADR-0053 §1), of the anomalies module (ADR-0052 §1), of the payslips module (ADR-0061 §1) and of the BPMN module,
// with its elements in Spanish words (ADR-0051 §4). The contract version (ADR-0041 §3), the body size of
// securityLimits with the kinds of file and only with a session (ADR-0043 §5), and the Idempotency-Key per user,
// freed by a refusal that asks to confirm who acts (ADR-0028 §6, RF-US-29) or that passes by itself (repeatable). Every answered failure goes to Anomalías:
// a 500 as an unexpected error and, of a refusal, what no screen causes, as a suspicious request (ADR-0052 §4 and §6).
import { readerRoutes } from "@backend/reading/readerRoutes";
import { AccessError } from "@modules/access/server/accessError";
import { AnomalyError } from "@modules/anomalies/server/anomalyError";
import { BpmnError } from "@modules/bpmn/server/bpmnError";
import { PayslipError } from "@modules/payslip/server/payslipError";
import { ApiError } from "@modules/request-guard/server/apiError";
import { createAnswerError, type Refusal } from "@modules/request-guard/server/answerError";
import { createApiVersionCheck } from "@modules/request-guard/server/apiVersionCheck";
import { createBodyLimit } from "@modules/request-guard/server/bodyLimit";
import { createIdempotency, defaultKeptMs } from "@modules/request-guard/server/idempotency";
import { SigninError } from "@modules/signin/server/signinError";
import { apiVersion } from "@shared/api-version";
import { refusalMessage } from "@shared/processes/refusalMessage";
import { securityLimits } from "@shared/security/securityLimits";
import type { AppEnv } from "./appEnv";
import { fileKinds } from "./fileKinds";
import { recordFailure } from "./recordFailure";
import { recordSuspicious } from "./recordSuspicious";
import { signin } from "./signin";
import { sureNow } from "./sureNow";

// The modules whose refusals are a status, a code and a message.
const plainRefusals = [SigninError, AnomalyError, PayslipError];

const refusalOf = (error: Error): Refusal | undefined => {
  if (error instanceof AccessError) return { status: error.status, body: error.refusal };
  if (plainRefusals.some((kind) => error instanceof kind))
    return {
      status: (error as SigninError).status,
      body: { code: (error as SigninError).code, message: error.message },
    };
  if (error instanceof BpmnError)
    return {
      status: error.status,
      body: { code: error.refusal.code, message: refusalMessage(error.refusal) },
    };
  return undefined;
};

export const answerError = createAnswerError<AppEnv>({
  refusalOf,
  onAnswered: ({ isFailure, route, code, error, status }, c) =>
    isFailure
      ? recordFailure(c.var, { where: route, error, status })
      : recordSuspicious(c, { where: route, code, error }),
});

export const apiVersionCheck = createApiVersionCheck({
  current: apiVersion,
  // ADR-0060 §4: what a device kept goes out before it takes the new version.
  isExempt: (path) => path === "/api/offline/send",
});

export const bodyLimit = createBodyLimit<AppEnv>({
  standardBytes: securityLimits.requestBytes,
  fileTypes: Object.values(fileKinds).map((kind) => kind.contentType),
  mayUpload: async (c) => (await signin.findSession(c)) !== undefined,
});

// Refusals that did nothing and pass: the same photo is read once the cap is raised (RF-GE-08) or the hour is over (accountCap).
const repeatable = new Set(["ai_cap_reached", "too_many_attempts"]);

export const idempotency = createIdempotency<AppEnv>({
  dbOf: (c) => c.var.db,
  userIdOf: (c) => c.var.session.userId,
  nowOf: (c) => c.var.clock(),
  // RNF-33: a clock gone ahead never forgets an answer before its time: the sale retried would be recorded twice.
  forgetBefore: async (c) => {
    const sure = await sureNow(c.var.db, c.var.clock(), 1);
    return sure && new Date(sure.getTime() - defaultKeptMs);
  },
  freesKey: (error) =>
    (error instanceof AccessError && error.refusal.code === "confirm_needed") ||
    (error instanceof ApiError && repeatable.has(error.code)),
  // ADR-0034 §5: a photo is read again with no harm.
  saysUnanswered: Object.values(readerRoutes),
  limits: {
    keyMax: securityLimits.idempotencyKeyLength,
    keysPerUser: securityLimits.idempotencyKeysPerUser,
  },
});
