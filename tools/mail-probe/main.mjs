// Entry of the mail probe (README.md, run.sh): node main.mjs empezar <port> | revisar | terminar.
import { cli } from "./probe.mjs";

process.exitCode = await cli(process.argv.slice(2), {
  fetch,
  log: console.log,
  folder: "/kept",
  clock: () => new Date(),
});
