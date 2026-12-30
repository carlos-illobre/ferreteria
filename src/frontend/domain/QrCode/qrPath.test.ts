// The QR of the computer's code (RF-US-02, ADR-0031 §4): as small as the link allows, with enough error correction for
// the logo in its center, and the finder squares left to QrCode.
import { encode } from "uqr";
import { expect, it } from "vitest";
import { qrPath } from "./qrPath";

const modulesOf = (path: string): string[] => path.match(/M\d+ \d+/g) ?? [];
const linkTo = (host: string, code = "AbCdEfGhIjKlMnOpQrSt-_"): string => `https://${host}/#qr=${code}`;

it.each(["ferrebress.ejemplo.com", "un-subdominio-bastante-largo.del-negocio.ejemplo.com"])(
  "RF-US-02: the link of %s, drawn module by module without its finder squares",
  async (host) => {
    const { data, size: whole } = encode(linkTo(host), { ecc: "Q", border: 0 });
    const { modules, size } = await qrPath(linkTo(host));
    expect(size).toBe(whole);
    const drawn = modulesOf(modules);
    const dark = data.flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}`] : [])));
    const far = size - 7;
    const finders = ["M0 0", "M6 6", `M${far} 0`, `M${size - 1} 6`, `M0 ${far}`, `M6 ${size - 1}`];
    expect(drawn.every((module) => dark.includes(module))).toBe(true);
    expect(finders.filter((module) => drawn.includes(module))).toEqual([]);
    expect(dark.length - drawn.length).toBe(3 * 33);
  },
);

it("RF-US-02: another code is another drawing", async () => {
  const one = await qrPath(linkTo("ferrebress.ejemplo.com"));
  expect(await qrPath(linkTo("ferrebress.ejemplo.com"))).toEqual(one);
  expect(await qrPath(linkTo("ferrebress.ejemplo.com", "another-code-of-22-cha"))).not.toEqual(one);
});
