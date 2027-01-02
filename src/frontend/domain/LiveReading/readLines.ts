// ADR-0034 §9: the lines of a document put on a sheet while it is read: what each one says and where it was in the paper.

// What a line says, to know it when the paper is read again.
export interface ReadLine {
  // As it is written in the paper.
  written: string;
  quantity: string | number | null;
  price: number | null;
}

// A line read, and its place in the paper.
export interface PlacedLine<L extends ReadLine = ReadLine> {
  line: L;
  at: number;
}

// One put on the sheet while its paper is read, and how its row was then: to know whether the person worked on it since (no longer
// on the sheet, they took it out); and its photo, to know it when it is read again.
export interface SeenLine<L extends ReadLine = ReadLine> extends PlacedLine<L> {
  id: number;
  text: string;
  photo: Blob;
}

export interface SheetRow {
  id: number;
  // Of a paper read again, and maybe one already on the sheet, or taken out of it (RF-GE-09).
  mayRepeat: boolean;
}
