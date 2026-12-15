// What the sample phone does, in a loop (lineamientos «Ingreso en la computadora» [SI]: the real phone
// Vender, selling and charging by itself). Each step touches the real screen inside the frame the way a
// seller would: it types in the finder, picks a suggestion, adds one more, opens «Cobrar», picks how the
// customer pays and charges.
type DemoStep = { wait: number; act: (doc: Document) => void };

const buttons = (doc: Document, selector: string): HTMLElement[] => [
  ...doc.querySelectorAll<HTMLElement>(selector),
];

const clickFirst = (doc: Document, selector: string): void => buttons(doc, selector)[0]?.click();

const clickByText = (doc: Document, selector: string, test: (text: string) => boolean): void =>
  buttons(doc, selector)
    .find((button) => test(button.textContent?.trim() ?? ""))
    ?.click();

const typeQuery = (doc: Document, value: string): void => {
  const input = doc.querySelector<HTMLInputElement>('input[role="combobox"]');
  const view = doc.defaultView;
  if (!input || !view) return;
  input.value = value;
  input.dispatchEvent(new view.Event("input", { bubbles: true }));
};

// Typed one letter at a time, then the first suggestion; «more» taps the new line's «+».
const addProduct = (query: string, more = 0): DemoStep[] => [
  ...[...query].map((_, index) => ({
    wait: 90,
    act: (doc: Document) => typeQuery(doc, query.slice(0, index + 1)),
  })),
  { wait: 650, act: (doc) => clickFirst(doc, '[role="option"]') },
  ...Array.from({ length: more }, () => ({
    wait: 420,
    act: (doc: Document) => clickFirst(doc, '[aria-label="Más"]'),
  })),
];

const charge = (payment: string): DemoStep[] => [
  { wait: 1400, act: (doc) => clickByText(doc, "button", (text) => text === "Cobrar") },
  { wait: 1300, act: (doc) => clickByText(doc, '[role="radio"]', (text) => text.startsWith(payment)) },
  {
    wait: 1300,
    act: (doc) => clickByText(doc, '[role="dialog"] button', (text) => text.startsWith("Cobrar $")),
  },
];

const nextRounds: DemoStep[][] = [
  [...addProduct("llave"), ...addProduct("disco", 1), ...addProduct("cable", 3), ...charge("Mercado Pago")],
  [...addProduct("silicona", 1), ...addProduct("cinta"), ...addProduct("cemento"), ...charge("Débito")],
  [...addProduct("cable", 2), ...addProduct("disco"), ...addProduct("llave"), ...charge("Efectivo")],
];

// The first round charges the sale already on the screen; the next ones put a new one together first.
// Between rounds: the «Cobrado» toast, then the empty screen waits for the next customer.
export const sellDemoSteps = { first: charge("Efectivo"), next: nextRounds, pause: 3200 };
