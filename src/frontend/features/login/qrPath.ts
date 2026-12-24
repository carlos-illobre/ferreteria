// RF-US-02 (ADR-0031 §4): the QR of the computer's code as the screen draws it: as small as the link allows (its size
// depends on the site's address), with enough error correction for the logo in its center to hide nothing it needs. The
// finder squares are drawn apart (QrCode). uqr is fetched only here, on Ingreso.
import type { QrDrawing } from "./computerQr";

const isEdge = (n: number, size: number): boolean => n < 7 || n >= size - 7;
const isFinder = (x: number, y: number, size: number): boolean =>
  isEdge(x, size) && isEdge(y, size) && (x < 7 || y < 7);

export const qrPath = async (text: string): Promise<QrDrawing> => {
  const { encode } = await import("uqr");
  const { data, size } = encode(text, { ecc: "Q", border: 0 });
  const modules = data
    .flatMap((row, y) =>
      row.map((isDark, x) => (isDark && !isFinder(x, y, size) ? `M${x} ${y}h1v1h-1z` : "")),
    )
    .join("");
  return { modules, size };
};
