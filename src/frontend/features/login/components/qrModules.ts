// The sign-in code of the mockup (29 × 29 modules): the three finder squares stay; the rest changes each
// time the code is renewed. The backend will send the real one-time code (CU-01, RF-US-02).
const FINDERS =
  "M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM22 0h7v7h-7zM23 1v5h5V1zM24 2h3v3h-3zM0 22h7v7H0zM1 23v5h5v-5zM2 24h3v3H2z";

const ALIGNMENT = "M22 22h5v5h-5zM23 23v3h3v-3zM24 24h1v1h-1z";

const FIRST =
  "M9 0h1v1H9zM11 0h2v1h-2zM14 1h1v2h-1zM16 0h2v1h-2zM19 1h1v1h-1zM9 2h2v1H9zM12 3h1v1h-1zM17 2h1v2h-1zM10 4h1v2h-1zM13 5h2v1h-2zM18 5h2v1h-2zM8 6h1v1H8zM15 6h1v2h-1zM20 7h1v1h-1zM0 8h1v2H0zM2 9h2v1H2zM5 8h1v1H5zM7 9h2v1H7zM10 8h3v1h-3zM14 9h1v1h-1zM16 8h2v2h-2zM19 9h3v1h-3zM23 8h1v1h-1zM25 9h2v1h-2zM28 8h1v2h-1zM1 11h1v2H1zM3 12h3v1H3zM8 11h1v1H8zM10 12h2v2h-2zM13 11h1v1h-1zM15 12h3v1h-3zM20 11h1v2h-1zM22 12h2v1h-2zM26 11h1v1h-1zM27 13h2v1h-2zM0 14h2v1H0zM4 15h1v2H4zM6 14h2v1H6zM9 15h1v1H9zM12 15h2v1h-2zM16 14h1v2h-1zM18 15h2v1h-2zM21 14h1v1h-1zM23 15h2v2h-2zM26 15h1v1h-1zM1 17h2v1H1zM5 18h2v1H5zM8 17h1v2H8zM10 18h3v1h-3zM14 17h1v1h-1zM16 18h1v1h-1zM19 17h2v1h-2zM22 18h1v2h-1zM24 17h1v1h-1zM27 17h1v2h-1zM0 19h1v1H0zM3 20h1v1H3zM9 20h2v1H9zM12 20h1v2h-1zM15 20h2v1h-2zM18 19h1v2h-1zM20 20h2v1h-2zM25 20h2v1h-2zM28 20h1v1h-1zM8 22h2v1H8zM11 23h1v1h-1zM13 22h2v2h-2zM16 23h3v1h-3zM20 22h1v1h-1zM22 22h5v5h-5zM23 23v3h3v-3zM24 24h1v1h-1zM9 25h1v2H9zM11 26h2v1h-2zM14 25h1v1h-1zM16 26h2v2h-2zM19 25h2v1h-2zM8 28h3v1H8zM13 28h2v1h-2zM19 27h1v2h-1zM27 27h2v2h-2zM28 23h1v2h-1z";

// Finder squares and the alignment square take these modules.
const isEdge = (n: number): boolean => n < 8 || n > 20;
const isFinder = (x: number, y: number): boolean => isEdge(x) && isEdge(y) && (x < 8 || y < 8);
const isAlignment = (x: number, y: number): boolean => x > 20 && x < 28 && y > 20 && y < 28;

// A new code, in the mockup: random modules around the fixed squares.
const renew = (): string => {
  let path = "";
  for (let index = 0; index < 29 * 29; index += 1) {
    const x = index % 29;
    const y = Math.floor(index / 29);
    const isFree = !isFinder(x, y) && !isAlignment(x, y);
    if (isFree && Math.random() < 0.46) path += `M${x} ${y}h1v1h-1z`;
  }
  return path + ALIGNMENT;
};

export const qrModules = { finders: FINDERS, first: FIRST, renew };
