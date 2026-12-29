// ADR-0037, RF-CF-27: every day, whether a service's key is about to expire (app/checkSecretExpiry.ts).
import { checkSecretExpiry } from "@backend/app/checkSecretExpiry";
import type { DailyTask } from "./runDailyTasks";

export const dailyTask: DailyTask = checkSecretExpiry;
