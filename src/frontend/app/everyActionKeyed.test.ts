// ADR-0028 §6: every action of the app sends its key, so a retry is the same action for the server, or is listed here because
// doing it again changes nothing. Read from the disk: an import would give the mocks in place of each api.ts.
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { expect, it } from "vitest";

// Done again, these leave everything as it was.
const repeatable = [
  // They put a value, whole.
  ...[
    "/api/admin/params",
    "/api/admin/publicData",
    "/api/admin/shopHours",
    "/api/backup/settings",
    "/api/secrets/save",
    "/api/mail/client",
  ],
  ...[
    "/api/settings/preferences",
    "/api/settings/shortcuts",
    "/api/settings/offline",
    "/api/settings/chargeAsk",
  ],
  ...["/api/feedback/state", "/api/feedback/seen"],
  ...["/api/orders/draft", "/api/orders/discounts"],
  ...["/api/catalog/barcode", "/api/catalog/savePhoto", "/api/product/markup", "/api/product/place"],
  // The unit chosen, whatever it was.
  "/api/product/unit",
  // It says whether the code is taken off or not.
  "/api/catalog/removeBarcode",
  // A file, kept by its content: twice, it is the same one (ADR-0026).
  ...["/api/catalog/photo", "/api/customers/logo", "/api/feedback/shot"],
  // They ask or show something, and keep nothing.
  ...["/api/sell/checkPrices", "/api/secrets/prepare", "/api/backup/drive/connect", "/api/reading/discard"],
  // Each QR is another one.
  ...["/api/mail/connect", "/api/payslips/phone/new"],
  ...["/api/catalog/phoneScan", "/api/receive/askPhoto", "/api/receive/photoClosed"],
];
// Without «Reintentar»: what fails is said where it was done, and the person starts it again.
const startedAgain = ["${base}/create", "${base}/rename", "${base}/restore"];
// Who comes in and who confirms: each code and each fingerprint serves once (ADR-0031).
const isSignIn = (path: string): boolean => path.startsWith("/api/login/") || path === "approvals[purpose]";

// Every action the app sends, from the files that send them: its address and whether it takes a key.
const root = new URL("..", import.meta.url);
const sentIn = (name: string): { path: string; hasKey: boolean }[] => {
  const source = ts.createSourceFile(name, readFileSync(new URL(name, root), "utf8"), ts.ScriptTarget.Latest);
  const found: { path: string; hasKey: boolean }[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      /^http\.(post|upload|uploadSeen|postUnkept)$/.test(node.expression.getText(source))
    )
      found.push({
        path: node.arguments[0]?.getText(source).replace(/["`]/g, "") ?? "",
        hasKey: node.arguments.length > 2,
      });
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
};

it("ADR-0028 §6: a new action sends its key, or says here why doing it again changes nothing", () => {
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
    (file) => /(^|\/)(api|\w+Api|discardReading|readPhoto)\.ts$/.test(file) && !file.includes("mocks/"),
  );
  const keyless = files
    .flatMap(sentIn)
    .filter(({ path, hasKey }) => !hasKey && !isSignIn(path))
    .map(({ path }) => path);
  expect([...new Set(keyless)].sort()).toEqual([...repeatable, ...startedAgain].sort());
});
