// ADR-0025 §3, Constitución 11.1: the texts of the anonymised sample. In a text that stays, each email, web and run
// of 7 digits or more (phone, CUIT, CUIL, DNI; never a date) is replaced in place, and so is all that follows a
// word that names a person or a place. A text that may name someone is rewritten whole, chunk by chunk: its contact
// labels («Tel.:», «Contacto», «CUIT») stay, the rest is invented.
import type { InventedKind, SampleInventor } from "./sampleInventor";

// Where a text is: a note of the list or the footer, a row of a group, a row of contacts, a column with no header.
export type TextPlace = "note" | "group" | "contact" | "loose";

const person = "contacto|vendedora?|asesora?|atenci[oó]n|atte";
const street = "avenida|avda|av|calle";
const address = `direcci[oó]n|domicilio|${street}`;
const other = "tels?|tel[eé]fonos?|cel|celular|whats ?app|wsp|fax|e-?mail|mail|correo|web|cuit|cuil|dni";
const word = (words: string): string => `(?<![\\p{L}\\d])(?:${words})(?![\\p{L}\\d])`;
const contactWord = new RegExp(word(`${person}|${address}|${other}`), "iu");
const label = new RegExp(`^(?:\\s*${word(`${person}|${address}|${other}`)}\\.?)+\\s*`, "iu");
const email = /[\p{L}\d._%+-]+@[\p{L}\d-]+\.[\p{L}\d.-]+/u;
const web = /(?:https?:\/\/|www\.)[^\s,;]+/iu;
const digitRun = /\+?\(?\d(?:[\s.()-]{0,2}\d){6,}/u;
const pieces = new RegExp(`(${email.source}|${web.source}|${digitRun.source})`, "giu");
const separator = /(\s+[-–|·/]\s+|\s*[,;:]\s*|\s{2,})/u;
const date = /^\d{1,2}([-/.])\d{1,2}\1\d{2,4}$/;
// What a note above the headers may say to stay (date, VAT, validity): any other note may name a person.
const listWord =
  /(?<!\p{L})(?:lista|precio|iva|neto|final|vigen|fecha|actualiz|oferta|descuento|bonific|moneda|peso|d[oó]lar|al[ií]cuota)/iu;
const company =
  /(?<!\p{L})(?:s\.a\.?|s\.r\.l\.?|srl|hnos|distribuidora|ferreter[ií]a|comercial|industrial|mayorista)(?!\p{L})/iu;
const personName = /^\p{Lu}[\p{L}'.-]*(?:\s+\p{Lu}[\p{L}'.-]*){1,3}$/u;

const piece = (match: string, inventor: SampleInventor): string => {
  if (email.test(match)) return inventor.email(match);
  if (web.test(match)) return "www.ejemplo.com";
  return date.test(match) ? match : inventor.digits(match);
};

// A text that stays: only its contact data changes.
const withPieces = (text: string, inventor: SampleInventor): string =>
  text.replace(pieces, (match) => piece(match, inventor));

const kindOf = (chunk: string, place: TextPlace): InventedKind => {
  if (place === "group") return "Rubro";
  if (company.test(chunk)) return "Proveedor";
  if (personName.test(chunk.trim())) return "Persona";
  return place === "note" ? "Nota" : "Texto";
};

const personWord = new RegExp(word(person), "iu");
const addressWord = new RegExp(word(address), "iu");
const streetFirst = new RegExp(`^\\s*${word(street)}`, "iu");
const letter = /\p{L}/u;

const labelKind = (found: string): InventedKind => {
  if (personWord.test(found)) return "Persona";
  return addressWord.test(found) ? "Calle" : "Texto";
};
const labelOf = (chunk: string): string => label.exec(chunk)?.[0] ?? "";

// A chunk with no letters keeps its form; after a label alone («Contacto:»), the next chunk is of the label's kind.
const chunkOf = (chunk: string, kind: InventedKind, inventor: SampleInventor): [string, InventedKind?] => {
  if (!letter.test(chunk)) return [chunk.replace(/\d+/g, (digits) => inventor.digits(digits))];
  const found = labelOf(chunk);
  if (streetFirst.test(found)) return [inventor.named("Calle", chunk)];
  const rest = chunk.slice(found.length);
  if (!letter.test(rest)) return [`${found}${rest}`, labelKind(found)];
  return [`${found}${inventor.named(found === "" ? kind : labelKind(found), rest)}`];
};

// A text that may name someone: every part with letters becomes invented, of the kind its place or label says.
const invented = (text: string, place: TextPlace, inventor: SampleInventor): string => {
  let next: InventedKind | undefined;
  const words = (chunk: string, at: number): string => {
    if (at % 2 === 1 || chunk === "") return chunk;
    const [made, kind] = chunkOf(chunk, next ?? kindOf(chunk, place), inventor);
    next = kind;
    return made;
  };
  const parts = text.split(pieces);
  return parts
    .map((part, at) => (at % 2 === 1 ? piece(part, inventor) : part.split(separator).map(words).join("")))
    .join("");
};

// A product's text keeps its words up to a person or a place named inside it («Tarugo - vendedor Juan Pérez»):
// from there on, it is invented as a contact.
const personOrPlace = new RegExp(word(`${person}|direcci[oó]n|domicilio|calle|avenida|avda`), "iu");
const kept = (text: string, inventor: SampleInventor): string => {
  const at = text.search(personOrPlace);
  if (at < 0) return withPieces(text, inventor);
  return `${withPieces(text.slice(0, at), inventor)}${invented(text.slice(at), "contact", inventor)}`;
};

export const sampleText = {
  withPieces,
  kept,
  invented,
  isContact: (text: string): boolean => [contactWord, email, web].some((pattern) => pattern.test(text)),
  isLabelled: (text: string): boolean => label.test(text),
  isListNote: (text: string): boolean => listWord.test(text) || date.test(text.trim()),
};
