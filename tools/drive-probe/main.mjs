// Entry of the Drive probe (README.md, run.sh): node main.mjs <port>.
import { cli } from "./probe.mjs";

process.exitCode = await cli(process.argv.slice(2), process.env, { fetch, log: console.log });
