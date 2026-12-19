// ADR-0025 §3, RF-LP-02: the issue that asks for a new parser: the file's name, the contract to fulfil and the
// anonymised sample as the parser's test. GitHub takes up to 65 536 characters: a wide sheet sends fewer rows.
import type { SheetBook } from "@backend/app/readBook";

export interface ParserIssue {
  title: string;
  body: string;
}

const MAX_BODY = 65_000;

const sampleJson = (book: SheetBook, rows: number): string =>
  [
    "[",
    book
      .map(({ name, rows: cells }) =>
        [
          `  { "name": ${JSON.stringify(name)}, "rows": [`,
          cells
            .slice(0, rows)
            .map((row) => `    ${JSON.stringify(row)}`)
            .join(",\n"),
          "  ] }",
        ].join("\n"),
      )
      .join(",\n"),
    "]",
  ].join("\n");

const bodyOf = (fileName: string, sample: string): string =>
  [
    "Llegó una planilla que ningún lector reconoce (RF-LP-02, ADR-0025 §3).",
    "",
    `- **Archivo:** \`${fileName}\``,
    "- **Lector:** un archivo nuevo en `src/backend/lists/parsers/` que cumple `src/backend/lists/parserContract.ts`, con esta muestra como prueba.",
    "- **Muestra anonimizada:** las notas de la lista, los encabezados y los productos; los números, cambiados por otros del mismo formato; los datos de contacto y todo otro texto, por otros inventados de la misma forma («Persona 1», «Rubro 1», `contacto1@ejemplo.com`, un CUIT con dígito verificador válido).",
    "",
    "```json",
    sample,
    "```",
  ].join("\n");

export const parserIssue = (fileName: string, book: SheetBook): ParserIssue => {
  let rows = Math.max(...book.map((sheet) => sheet.rows.length), 0);
  let body = bodyOf(fileName, sampleJson(book, rows));
  while (body.length > MAX_BODY && rows > 1) {
    rows = Math.floor(rows / 2);
    body = bodyOf(fileName, sampleJson(book, rows));
  }
  return { title: `Lector nuevo: ${fileName}`, body };
};
