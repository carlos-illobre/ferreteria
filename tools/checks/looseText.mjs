// docs/ux/lineamientos.md «Letra grande», RF-CF-28: every size of text comes from the theme's scale (--t13, --l18), so the mode changes them
// all at once; and what belongs to the mode hangs from its attribute, on the computer's width only: it never touches the ordinary look.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { filesUnder, report } from "./files.mjs";

const theme = "src/modules/ui-kit/client/theme/";
// The diagram's own drawing (ADR-0051), the server's PDFs, and invented pictures.
const others = ["src/modules/bpmn/", "src/modules/payslip/server/", "/mocks/"];
const isRead = (file) => !others.some((other) => file.includes(other)) && !/\.test\.tsx?$/.test(file);

const looseCss = /(?<![\w-])(font-size|line-height|font)\s*:[^;{}]*(?<![\w.-])\d*\.?\d+(px|rem|pt)\b/;
const looseCode = /\bfontSize\s*[:=]\s*[{"'`]*\d/;
const uncommented = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");

export const hasLooseText = (file, text) =>
  isRead(file) && (file.endsWith(".css") ? looseCss.test(uncommented(text)) : looseCode.test(text));

// The at-rules around a place of a stylesheet, from the outside in.
const around = (css, place) => {
  const open = [];
  let from = 0;
  for (let at = 0; at < place; at += 1) {
    if (css[at] === "{") open.push(css.slice(from, at).trim());
    if (css[at] === "}") open.pop();
    if ("{};".includes(css[at])) from = at + 1;
  }
  return open;
};
const onComputer = /@media \(min-width: 900px\)/;

export const escapesMode = (text) => {
  const css = uncommented(text);
  const places = [...css.matchAll(/\[data-text/g)].map(({ index }) => index);
  return places.some((place) => !around(css, place).some((rule) => onComputer.test(rule)));
};

// A size says in its name what it measures in the ordinary look: --t13 is 13px.
export const wrongTokens = (tokens) =>
  [...tokens.matchAll(/--([tlh])(\d+)(?:-(\d))?: ([^;]+);/g)]
    .filter(([, , whole, part, value]) => value !== `${whole}${part ? `.${part}` : ""}px`)
    .map(([line]) => line);

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = filesUnder(["src"], [".css", ".ts", ".tsx"]).map((file) => [
    file,
    readFileSync(file, "utf8"),
  ]);
  const named = (test) => files.filter(([file, text]) => test(file, text)).map(([file]) => file);
  report("Medida de letra suelta: usá la escala del tema (--t…, --l…)", named(hasLooseText));
  report(
    "Una regla de «Letra grande» fuera de @media (min-width: 900px): tocaría el celular",
    named((file, text) => file.endsWith(".css") && escapesMode(text)),
  );
  report(
    "La escala tiene que medir lo que dice su nombre",
    wrongTokens(readFileSync(`${theme}tokens.css`, "utf8")),
  );
}
