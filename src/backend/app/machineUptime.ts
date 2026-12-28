// The seconds since the machine started: they pass with the time that really passes, whatever is done to its clock, and go
// on when the application starts again (RNF-33). Tests replace it.
import { uptime } from "node:os";

export const machineUptime = { seconds: (): number => Math.floor(uptime()) };
