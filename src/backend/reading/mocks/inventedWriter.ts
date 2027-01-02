// ADR-0067 §9: the scripted AI that writes recipes, for the tests, the end-to-end ones and development: it takes the table's header from the
// sample and names its columns by their usual titles. A column «Gremio» makes it doubt, as a real one would. No provider is asked.
import type { Answering } from "../aiAdapter";

const findTitle = (titles: string[], ...words: RegExp[]): string | undefined =>
  words.map((word) => titles.find((title) => word.test(title))).find((title) => title !== undefined);

// The first row of the sample with a code and a price among its titles.
const headerIn = (sample: string): { titles: string[]; row: number } | null => {
  for (const line of sample.split("\n")) {
    const [, row, cells] = /^(\d+) (\[.*\])$/.exec(line) ?? [];
    const titles = cells ? (JSON.parse(cells) as unknown[]).filter((cell) => typeof cell === "string") : [];
    if (row && findTitle(titles, /^c[oó]d/i) && findTitle(titles, /precio|lista|gremio/i))
      return { titles, row: Number(row) };
  }
  return null;
};

const nothing = {
  receta: "",
  preguntas: [],
  noSePuede: "La planilla no tiene una tabla con códigos y precios.",
};

const doubtOf = (titles: string[], [sheet, row]: [string, number]): object[] =>
  titles.includes("Gremio")
    ? [
        {
          ...{
            pregunta: "¿Qué precio nos cobra el proveedor?",
            porQue: "La planilla tiene dos columnas de precio.",
          },
          ...{
            hoja: sheet,
            fila: row + 1,
            opciones: ["El de la columna «Gremio»", "El de la columna «Lista»"],
          },
        },
      ]
    : [];

const priceOf = (titles: string[], text: string): string | undefined => {
  const told = /→ El de la columna «(Gremio|Lista)»/.exec(text)?.[1];
  return told ?? findTitle(titles, /^precio$/i, /precio|lista|gremio/i);
};

export const inventedWriter: Answering = async ({ text }) => {
  const header = headerIn(text);
  if (!header) return { output: nothing, costUsdE6: 1000 };
  const { titles, row } = header;
  const code = findTitle(titles, /^c[oó]d/i) as string;
  const name = findTitle(titles, /desc|detalle|producto|art[ií]culo/i) ?? code;
  const packTitle = findTitle(titles, /bulto|caja/i);
  const vatTitle = findTitle(titles, /^iva$/i);
  const receta = JSON.stringify({
    ...{ version: 1, supplier: "Proveedor nuevo", isWithVat: null, decimal: "," },
    blocks: [
      {
        header: { titles: [code, name] },
        fields: {
          ...{ code, name, price: priceOf(titles, text) },
          ...(packTitle ? { unitsPerPack: packTitle } : {}),
          ...(vatTitle ? { vatRate: vatTitle } : {}),
        },
      },
    ],
  });
  const sheet = /## Hoja «(.+?)» \(/.exec(text)?.[1] ?? "";
  const preguntas = text.includes("# Lo que ya contestó") ? [] : doubtOf(titles, [sheet, row]);
  return { output: { receta, preguntas, noSePuede: null }, costUsdE6: 1000 };
};
