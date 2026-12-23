// A diagram's name folded for comparing: lowercase and without accents, so «Recepción», «recepcion» and «RECEPCIÓN»
// are the same name (RF-PN-13, 409 diagram_name_taken).
export const diagramNameKey = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
