// RF-TE-43: the cursor in Vender's search box, for the next customer.
export const toFinder = (): void =>
  document.querySelector<HTMLElement>('[data-shortcut="sell.find"]')?.focus();
