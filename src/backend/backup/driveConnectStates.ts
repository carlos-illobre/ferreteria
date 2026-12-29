// The state of «Conectar Google Drive» (ADR-0048 §3.1, RF-CF-08), for driveConnectStateMinutes (securityLimits).
import { googleReturnStates } from "@backend/app/googleReturnStates";
import type { GoogleChecks } from "@modules/signin/server/google";
import { securityLimits } from "@shared/security/securityLimits";

export type DriveConnectChecks = GoogleChecks;

export const driveConnectStates = googleReturnStates(securityLimits.driveConnectStateMinutes);
