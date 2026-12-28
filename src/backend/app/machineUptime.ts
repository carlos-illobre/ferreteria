// The seconds since the machine started and which start it is: they go with the time that really passes, whatever is done to
// its clock, and go on when the application starts again (RNF-33). Tests replace them.
import { readFileSync } from "node:fs";
import { uptime } from "node:os";

// Linux gives each start its own; elsewhere (development), always the same: the seconds then tell nothing of a restart.
const boot = (): string => {
  try {
    return readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim();
  } catch {
    return "";
  }
};

const seconds = (): number => Math.floor(uptime());

// The seconds that surely passed since that moment of that start: in another one, only those since it.
const since = (then: { boot_id: string; uptime_s: number }): number => {
  const now = machineUptime.seconds();
  return then.boot_id === machineUptime.boot() ? Math.max(0, now - then.uptime_s) : now;
};

export const machineUptime = { seconds, boot, since };
