// CU-01
// lineamientos «Ingreso en la computadora» [SI]: the 1536 × 1024 canvas is scaled to fit the window in
// height and stretched in width (--x: the spare width, shared by the text, the scene and the card).
import { useEffect, useRef } from "preact/hooks";

const WIDTH = 1536;
const HEIGHT = 1024;

const fit = (canvas: HTMLElement): void => {
  const scale = Math.min(innerWidth / WIDTH, innerHeight / HEIGHT);
  canvas.style.setProperty("--k", String(scale));
  canvas.style.setProperty("--x", `${Math.max(0, innerWidth / scale - WIDTH)}px`);
};

export const useCanvasScale = (): { current: HTMLDivElement | null } => {
  const canvas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const resize = (): void => {
      if (canvas.current) fit(canvas.current);
    };
    resize();
    addEventListener("resize", resize);
    return () => removeEventListener("resize", resize);
  }, []);
  return canvas;
};
