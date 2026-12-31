// ADR-0064: the permission is the unit; a role is only a named group of them. So nothing asks who somebody is, only what
// they may do (`canDo("…")`, `allow("…")`): a role's id or name in the code fails here, outside the folders that make, give
// and show the roles.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { filesUnder, report } from "./files.mjs";

// The folders that make, give and show the roles.
const own = [
  "src/modules/access/",
  "src/shared/roles/",
  "src/backend/roles/",
  "src/frontend/features/roles/",
  "src/frontend/domain/RoleGiving/",
  "src/frontend/features/admin/components/UserRole",
  "src/backend/app/access.ts",
  "src/backend/db/migrations/",
  "src/backend/db/seed/",
  // Development only: the sample account as one role sees the app.
  "src/frontend/app/frame/devStates.ts",
];

const names = "(?:super)?administrador|encargado|gerente|contador|rrhh";
// Near a word about roles: a tab, a screen or a file may be called «admin» too.
const aboutRoles = /\broles?\b(?!\s*=\s*["'{])|role_?(?:id|name)/i;
const nearRoles = [
  // Compared, either way round, or as a case of a switch.
  new RegExp(`(?:[=!]==?|\\bcase)\\s*["'\`](?:admin|${names})["'\`]`, "i"),
  new RegExp(`["'\`](?:admin|${names})["'\`]\\s*[=!]==?`, "i"),
  // Looked for, in a list or as the start of a name; kept in a name of its own; or in a list to look in.
  /(?:includes|has|some|find|indexOf|startsWith|endsWith|match|test)\(\s*["'`](?:super)?(?:admin|encargad|gerent|contador|rrhh)/i,
  new RegExp(`(?:const|let)\\s+\\w+\\s*=\\s*["'\`](?:admin|${names})["'\`]`, "i"),
  new RegExp(`\\[[^\\]]*["'\`](?:admin|${names})["'\`][^\\]]*\\]`, "i"),
  new RegExp(`["'\`][=!<>]*["'\`]\\s*,\\s*["'\`](?:admin|${names})["'\`]`, "i"),
];
const anywhere = [
  /["'`]superAdmin["'`]/,
  /\bisFixedRole\b/,
  // A role compared with a text of the code, or asked whether it is one of the two.
  /\brole(_?Id|\??\.(id|name|fixed))["'`]?\)?\s*(===|!==|,\s*["'`]=["'`],)\s*["'`]/i,
  /\brole\??\.(?:isFixed|fixed)\b/i,
  /roles(\.value)?\??\.(includes|has|some|find)\(\s*["'`]/i,
  // Who the two protected ones are is known only by the folders above (protectedRoles.ts).
  /from\s+["'][^"']*roles\/protectedRoles["']/,
];

const windowOf = (lines, at) => lines.slice(Math.max(0, at - 2), at + 3).join("\n");
const asksNear = (text) => {
  const lines = text.split("\n");
  return lines.some(
    (line, at) => nearRoles.some((look) => look.test(line)) && aboutRoles.test(windowOf(lines, at)),
  );
};

const isRead = (file) =>
  !own.some((folder) => file.startsWith(folder)) && !/\.test\.tsx?$|Fixtures\.tsx?$|\/mocks\//.test(file);

const withoutComments = (text) => text.replace(/^\s*\/\/.*$/gm, "");

export const asksForRole = (file, text) =>
  isRead(file) &&
  (anywhere.some((look) => look.test(withoutComments(text))) || asksNear(withoutComments(text)));

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  report(
    "Pregunta por un rol: preguntá por el permiso (canDo, allow), ADR-0064",
    filesUnder(["src"], [".ts", ".tsx"]).filter((file) => asksForRole(file, readFileSync(file, "utf8"))),
  );
