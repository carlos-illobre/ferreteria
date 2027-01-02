// CU-27 RF-LP-23: the address of a supplier's sheet, at a row of one of its tabs if it is for that row.
export interface SheetPlace {
  tab: string;
  // Its number in the file.
  row: number;
}

export const sheetAddress = (sheetId: string, place?: SheetPlace): string => {
  const address = `/lists/sheet/${encodeURIComponent(sheetId)}`;
  return place ? `${address}?tab=${encodeURIComponent(place.tab)}&row=${place.row}` : address;
};
