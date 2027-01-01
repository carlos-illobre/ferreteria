// CU-13 RF-CO-10: what was pressed in the table goes away with its answer: the cursor goes to the quantity of its line, not out of the table.
const quantityOf = (row: Element | null | undefined): HTMLElement | null | undefined =>
  row?.querySelector<HTMLElement>("[aria-label=Más]");

export const keepCursor = ({ currentTarget }: Event): void => {
  const row = (currentTarget as HTMLElement).closest("tr");
  (quantityOf(row) ?? quantityOf(row?.previousElementSibling))?.focus();
};
