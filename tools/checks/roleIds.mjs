// ADR-0064: the permission is the unit; a role is only a named group of them. So nothing asks who somebody is, only what
// they may do (`canDo("…")`, `allow("…")`): a role's id or name in the code fails here, outside the folders that make, give
// and show the roles.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { filesUnder, report } from "./files.mjs";

const own = [
  "src/modules/access/",
  "src/shared/roles/",
  "src/backend/roles/",
  "src/frontend/features/roles/",
  "src/backend/app/access.ts",
  "src/backend/db/migrations/",
  "src/backend/db/seed/",
  // Development only: the sample account as one role sees the app.
  "src/frontend/app/frame/devStates.ts",
];

const asks = [
  /["'`]superAdmin["'`]/,
  // A role compared with a text of the code: `role.id === "…"`, `roles.includes("…")`, `role_id", "=", "…"`.
  /\brole(_?Id|\??\.(id|name|fixed))["'`]?\)?\s*(===|!==|,\s*["'`]=["'`],)\s*["'`]/i,
  /roles(\.value)?\??\.(includes|has|some|find)\(\s*["'`]/i,
  /(===|!==|\.includes\()\s*["'`](super)?administrador["'`]/i,
];

const isRead = (file) =>
  !own.some((folder) => file.startsWith(folder)) && !/\.test\.tsx?$|Fixtures\.tsx?$|\/mocks\//.test(file);

const withoutComments = (text) => text.replace(/^\s*\/\/.*$/gm, "");

export const asksForRole = (file, text) =>
  isRead(file) && asks.some((look) => look.test(withoutComments(text)));

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  report(
    "Pregunta por un rol: preguntá por el permiso (canDo, allow), ADR-0064",
    filesUnder(["src"], [".ts", ".tsx"]).filter((file) => asksForRole(file, readFileSync(file, "utf8"))),
  );
