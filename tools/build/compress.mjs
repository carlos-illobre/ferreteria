// ADR-0028 §4: the frontend's text files and the barcode reader's .wasm leave the build already compressed with brotli at its best
// level, so the server sends them without spending CPU on each request (staticFrontend.ts picks .br).
import { readFileSync, writeFileSync } from "node:fs";
import { brotliCompressSync, constants } from "node:zlib";
import { filesUnder } from "../checks/files.mjs";

const text = [".html", ".js", ".css", ".svg", ".json", ".webmanifest", ".txt", ".wasm"];
const options = { params: { [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY } };

for (const file of filesUnder(["dist/frontend"], text)) {
  writeFileSync(`${file}.br`, brotliCompressSync(readFileSync(file), options));
}
