// ADR-0025 §3, Constitución 11.1: the file's name and the sheets' names in the sample. They often carry the
// supplier's or a person's name, so only the words that speak of the list or the sheet («Lista», «precios»,
// «Hoja1»), the dates, the months and the short numbers stay; every other word is invented («Texto 1»), and mails, webs and
// phones change as in any kept text. Only letters, digits, spaces and «._()-» stay, so the name can't break the
// issue's Markdown nor its title; at most 100 characters, the extension apart.
import type { SampleInventor } from "@backend/app/sampleInventor";
import { sampleText } from "@backend/app/sampleText";

const maxLength = 100;

const month =
  "ene(?:ro)?|feb(?:rero)?|marzo|abr(?:il)?|mayo|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep(?:tiembre)?|set(?:iembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?";
const listWord = new RegExp(
  `^(?:${month}|listas?|precios?|iva|netos?|final(?:es)?|vigentes?|vigencia|fechas?|actualizad[ao]s?|actualizaci[oó]n|ofertas?|descuentos?|bonificaci(?:[oó]n|ones)|monedas?|pesos?|d[oó]lar(?:es)?|al[ií]cuotas?|hojas?|sheet|planillas?|productos?|art[ií]culos?|stock)\\d*$`,
  "iu",
);
const letter = /\p{L}/u;
const extension = /\.(?:xlsx|xls|csv)$/iu;
const unsafe = /[^\p{L}\p{N} ._()-]/gu;

const word = (token: string, inventor: SampleInventor): string =>
  !letter.test(token) || listWord.test(token) ? token : inventor.named("Texto", token);

export const sampleName = (name: string, inventor: SampleInventor): string => {
  const kind = extension.exec(name)?.[0] ?? "";
  const stem = sampleText
    .withPieces(name.slice(0, name.length - kind.length), inventor)
    .split(/([\s_.-]+)/u)
    .map((token, at) => (at % 2 === 1 ? token : word(token, inventor)))
    .join("")
    .replace(unsafe, "-");
  return `${stem.slice(0, maxLength)}${kind.toLowerCase()}`;
};
