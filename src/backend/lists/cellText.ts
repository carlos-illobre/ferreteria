// CU-05: a sheet's cell as clean text: the lists pad and double spaces («MADERA  6x1 D»); empty: "".
type Cell = string | number | null | undefined;

export const cellText = (cell: Cell): string =>
  String(cell ?? "")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
