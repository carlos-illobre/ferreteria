// Tests only (RF-CF-33): a process that takes the order left for the start (databaseOrder) and is killed (SIGKILL) just before its
// n-th step on the disk; with fewer steps than n, it ends well. Arguments: the database's file and n.
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import process from "node:process";

const [, , dbFile, killAt] = process.argv;
let steps = 0;
for (const name of ["renameSync", "rmSync", "writeSync", "openSync", "fsyncSync"]) {
  const original = fs[name];
  fs[name] = (...args) => {
    steps += 1;
    if (steps === Number(killAt)) process.kill(process.pid, "SIGKILL");
    return original(...args);
  };
}
syncBuiltinESMExports();
const { databaseOrder } = await import("./databaseOrder.ts");
databaseOrder.take(dbFile);
