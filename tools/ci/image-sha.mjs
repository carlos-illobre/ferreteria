// Whether the image archive deploy.yml downloaded is the one imagen.yml built (ADR-0041 §6): the `construir` job of
// imagen.yml prints `imagen-sha256=<sha256 of imagen.tar>` in a step of its own, and its log is the one place no
// other job of the run can write to (any of them could replace the artifact). Reads that job's log on stdin and
// compares the file's SHA-256 with the value logged. Only a whole line, right after the log's timestamp, counts
// (the build's own output comes prefixed, `#7 0.3 …`), and the value must be one: two different values, or none,
// fail. Run: node tools/ci/image-sha.mjs <imagen.tar> < <job log>
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const line = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z imagen-sha256=([0-9a-f]{64})\r?$/;

// The single SHA-256 the log states, or null.
export const loggedSha = (log) => {
  const values = new Set(
    log
      .split("\n")
      .map((text) => line.exec(text)?.[1])
      .filter(Boolean),
  );
  return values.size === 1 ? [...values][0] : null;
};

export const fileSha = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

const main = ([path]) => {
  const logged = loggedSha(readFileSync(0, "utf8"));
  if (logged === null) {
    console.error("El registro del trabajo que construyó la imagen no dice un único imagen-sha256.");
    process.exit(1);
  }
  const actual = fileSha(path);
  if (actual !== logged) {
    console.error(`La imagen bajada (${actual}) no es la que se construyó (${logged}): no la publico.`);
    process.exit(1);
  }
  console.log(`La imagen bajada es la que se construyó (${actual}).`);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main(process.argv.slice(2));
