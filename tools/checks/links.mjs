// ADR-0020: every relative link in the Markdown documents points to a file that exists.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { filesUnder, report } from "./files.mjs";

const link = /\[[^\]]*\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g;
const withoutCode = (text) => text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
const isLocal = (target) => !/^([a-z][a-z+.-]*:|#)/i.test(target);

const broken = (file) =>
  [...withoutCode(readFileSync(file, "utf8")).matchAll(link)]
    .map((match) => match[1])
    .filter(isLocal)
    .filter((target) => {
      const path = decodeURIComponent(target.split(/[#?]/)[0]);
      return !existsSync(path.startsWith("/") ? join(".", path) : join(dirname(file), path));
    })
    .map((target) => `${file} → ${target}`);

report("Enlace roto", filesUnder(["."], [".md"]).flatMap(broken));
