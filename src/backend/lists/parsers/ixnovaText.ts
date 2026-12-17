// CU-05: an IXNOVA cell as clean text: the list pads and doubles spaces («MADERA  6x1 D»).
type Cell = string | number | null | undefined;

export const ixnovaText = (cell: Cell): string =>
  String(cell ?? "")
    .replace(/\s+/g, " ")
    .trim();
