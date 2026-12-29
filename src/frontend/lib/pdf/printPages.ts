// RF-RS-41 ADR-0061 §5: prints pictures of A4 pages, each on its own sheet, and nothing of the screen. They hang from the body and not from the
// screen's tree: the paper is narrower, so the screen is drawn again as the phone's while it prints.
import styles from "./printPages.module.css";

let printed: HTMLElement | null = null;
const clear = (): void => {
  printed?.remove();
  printed = null;
};
// Gone when it has printed. Android says so at each preview and draws the page again if the paper changes: there, with the first thing the
// person does afterwards.
const clearAfter = (): void => {
  const isAndroid = navigator.userAgent.includes("Android");
  for (const event of ["pointerdown", "keydown", "popstate", ...(isAndroid ? [] : ["afterprint"])])
    addEventListener(event, clear, { once: true, capture: true });
};

export const printPages = async (pages: readonly string[]): Promise<void> => {
  clear();
  const sheets = document.createElement("div");
  sheets.className = String(styles.sheets);
  sheets.ariaHidden = "true";
  const pictures = pages.map((page) => Object.assign(new Image(), { src: page, alt: "" }));
  // Not loaded, a picture would leave its sheet blank.
  await Promise.all(pictures.map((picture) => picture.decode()));
  sheets.append(...pictures);
  document.body.append(sheets);
  printed = sheets;
  clearAfter();
  window.print();
};
