// CU-27 RF-LP-21 RF-LP-23: the addresses of a supplier's sheet: at a row of one of its tabs if it is for that row; and, not imported yet, what it asks.
export interface SheetPlace {
  tab: string;
  // Its number in the file.
  row: number;
}

export const sheetAddress = (sheetId: string, place?: SheetPlace): string => {
  const address = `/lists/sheet/${encodeURIComponent(sheetId)}`;
  return place ? `${address}?tab=${encodeURIComponent(place.tab)}&row=${place.row}` : address;
};

export const pathAddress = (sheetId: string): string => `/lists/path/${encodeURIComponent(sheetId)}`;
