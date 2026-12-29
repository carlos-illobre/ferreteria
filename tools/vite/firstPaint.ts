// S11 NEW-22: the browser paints nothing until the app's script has run (Chrome, RNF-04): the page that loads again keeps
// the screen before it meanwhile, and in dark mode there is no white flash, since the script sets the mode. The build
// writes its own script tag, so the attribute goes on that one.
import type { Plugin } from "vite";

const ENTRY = '<script type="module"';

export const holdFirstPaint = (html: string): string => {
  if (!html.includes(ENTRY)) throw new Error("index.html no trae el script de la aplicación.");
  return html.replace(ENTRY, `${ENTRY} blocking="render"`);
};

export const firstPaint = (): Plugin => ({
  name: "ferrebress-first-paint",
  apply: "build",
  transformIndexHtml: { order: "post", handler: holdFirstPaint },
});
