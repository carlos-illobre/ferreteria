// RF-US-07: «Agregar a la venta» from another screen opens Vender with ?add=<product id>; the product goes to
// the sale once, and the address loses the parameter.
export const takeProductToAdd = (): string | null => {
  const url = new URL(window.location.href);
  const id = url.searchParams.get("add");
  if (id === null) return null;
  url.searchParams.delete("add");
  history.replaceState(history.state, "", url);
  return id;
};
