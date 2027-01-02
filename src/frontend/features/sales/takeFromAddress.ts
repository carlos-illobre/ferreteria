// What another screen asks Ventas del día to open (RF-SC-34: a day; RF-VE-13: a sale of it); the address loses it once taken.
export const takeFromAddress = (name: "day" | "sale"): string | null => {
  const url = new URL(window.location.href);
  const value = url.searchParams.get(name);
  if (value === null) return null;
  url.searchParams.delete(name);
  history.replaceState(history.state, "", url);
  return value;
};
