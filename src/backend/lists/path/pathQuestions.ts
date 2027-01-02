// CU-04 RF-LP-02 RF-LP-06 ADR-0067 §7: the questions that are not of a cause of the sheet: whose list it is, what the AI could not know, and
// whether the prices include VAT when nobody said it yet.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SheetQuestion } from "@shared/lists/sheetPathTypes";
import { foldText } from "../recipe/foldText";
import type { AskedCause } from "../question/askedCause";
import type { Choice } from "../settle/causeTypes";
import type { WriterDoubt } from "../writer/writerAnswer";
import type { SheetRow } from "./pathTypes";

const unknownNote =
  "Si no sabés, le preguntamos a otra persona que importe listas. Mientras tanto siguen los precios de ahora.";

interface Plain extends Pick<SheetQuestion, "ask" | "why" | "other"> {
  key: string;
  kind: AskedCause["kind"];
  options: [text: string, note: string | null][];
  choices?: Choice[];
}

const plainQuestion = ({ key, kind, options, choices = [], ...words }: Plain): AskedCause => {
  const question: SheetQuestion = {
    ...words,
    ...{ id: "", turn: null, isBeforeImporting: false, hint: null, notice: null, solves: 0 },
    ...{ product: null, hasAnotherProduct: false, changes: [], canPoint: false, unknownNote },
    options: options.map(([text, note], at) => ({ id: `option-${at}`, text, note, isMoney: false })),
    ...{ unknownBy: null, piece: null },
  };
  const byId = Object.fromEntries(choices.map((choice, at) => [`option-${at}`, choice]));
  return { key, kind, rowKeys: [], titles: [], variants: [{ question, choices: byId, place: null }] };
};

const mostSuppliers = 4;

// «Lista 3GE 26-08-26.xlsx» → «3GE».
const nameIn = (file: string): string =>
  file
    .replace(/\.[a-z]+$/i, "")
    .replace(/\d{1,4}[-_./ ]\d{1,2}[-_./ ]\d{1,4}/g, " ")
    .replace(/\b(?:listas?|de|precios?|proveedor|nuev[ao]s?|vigente|actualizad[ao])\b/gi, " ")
    .replace(/[_\s-]+/g, " ")
    .trim();

const wordsIn = (text: string): string[] =>
  foldText(text)
    .split(/[^\p{L}\d]+/u)
    .filter((word) => word.length > 2);

// The ones whose name has a word of the file's first.
export const supplierQuestion = async (db: Kysely<Database>, sheet: SheetRow): Promise<AskedCause> => {
  const rows = await db.selectFrom("supplier").select("name").orderBy("name").execute();
  const words = new Set(wordsIn(sheet.file_name));
  const isAlike = ({ name }: { name: string }): boolean => wordsIn(name).some((word) => words.has(word));
  const alike = rows.filter(isAlike).slice(0, mostSuppliers);
  const found = nameIn(sheet.file_name);
  const isKnown = rows.some(({ name }) => foldText(name) === foldText(found));
  const options: Plain["options"] = [
    ...alike.map(({ name }): [string, string] => [name, "Ya tiene lista o productos"]),
    ...(found && !isKnown ? [[found, "Proveedor nuevo"] as [string, string]] : []),
  ];
  return plainQuestion({
    ...{ key: "supplier", kind: "newPrice", ask: "¿De qué proveedor es esta lista?", options },
    why: "No conocemos este formato de planilla.",
    other: { label: "Es de otro", example: "Escribí el nombre del proveedor." },
  });
};

export const doubtQuestion = ({ ask, why, options }: WriterDoubt, number: number): AskedCause =>
  plainQuestion({
    ...{ key: `doubt-${number}`, kind: "newPrice", ask, why: why || null },
    options: options.map((text) => [text, null]),
    other: { label: "Ninguno de estos", example: "Contalo en pocas palabras." },
  });

// RF-LP-06: a known format whose sheet does not say it, and nobody answered yet.
export const vatQuestionStep = (): AskedCause =>
  plainQuestion({
    ...{ key: "vat", kind: "vat", ask: "¿Los precios de esta lista incluyen IVA?" },
    why: "La planilla no lo dice.",
    options: [
      ["Sí, con IVA", null],
      ["No, sin IVA", null],
    ],
    choices: [
      { kind: "vat", isWithVat: true },
      { kind: "vat", isWithVat: false },
    ],
    other: null,
  });
