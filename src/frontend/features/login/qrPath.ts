// RF-US-02 (ADR-0031 §4): the QR of the computer's code as the screen draws it: version 3, 29 × 29 modules like the
// approved drawing, with the highest error correction so the logo in its center hides nothing it needs. The finder
// squares are drawn apart (QrCode). uqr is fetched only here, on Ingreso.
const SIZE = 29;

const isEdge = (n: number): boolean => n < 7 || n >= SIZE - 7;
const isFinder = (x: number, y: number): boolean => isEdge(x) && isEdge(y) && (x < 7 || y < 7);

export const qrPath = async (text: string): Promise<string> => {
  const { encode } = await import("uqr");
  const { data } = encode(text, { ecc: "H", minVersion: 3, maxVersion: 3, border: 0 });
  return data
    .flatMap((row, y) => row.map((isDark, x) => (isDark && !isFinder(x, y) ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
};
