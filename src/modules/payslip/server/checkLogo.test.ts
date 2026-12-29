// RF-RS-07 RNF-30 ADR-0061 §6: a logo that is not what it says never gets opened.
import { crc32, deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { checkLogo } from "./checkLogo";
import { approvedLogo } from "./payslipFixtures";

const chunk = (type: string, data: Buffer): Buffer => {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  sum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, sum]);
};
const signature = approvedLogo.subarray(0, 8);
const end = chunk("IEND", Buffer.alloc(0));

interface Declared {
  width?: number;
  height?: number;
  tail?: number[];
  // The pixels it really has.
  pixels?: Buffer;
}
const headerOf = ({ width = 2, height = 2, tail = [8, 6, 0, 0, 0] }: Declared): Buffer => {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
  data.set(tail, 8);
  return chunk("IHDR", data);
};
const pngOf = (declared: Declared = {}): Buffer =>
  Buffer.concat([
    ...[signature, headerOf(declared)],
    ...[chunk("IDAT", deflateSync(declared.pixels ?? Buffer.alloc(18))), end],
  ]);

describe("checkLogo", () => {
  it("RF-RS-07: lets the device's PNG through, with or without transparency", () => {
    expect(checkLogo(approvedLogo)).toBeNull();
    expect(checkLogo(pngOf())).toBeNull();
    expect(checkLogo(pngOf({ tail: [8, 2, 0, 0, 0], pixels: Buffer.alloc(14) }))).toBeNull();
  });

  it("RNF-30: refuses what is not a PNG, and one that weighs too much", () => {
    expect(checkLogo(Buffer.from("<svg onload=alert(1)>"))).toBe("notPng");
    expect(checkLogo(new Uint8Array())).toBe("notPng");
    expect(checkLogo(Buffer.concat([approvedLogo, Buffer.alloc(300 * 1024)]))).toBe("tooHeavy");
  });

  it("RNF-30: refuses the size it declares before unpacking it", () => {
    expect(checkLogo(pngOf({ width: 601 }))).toBe("tooBig");
    expect(checkLogo(pngOf({ height: 4_000_000_000 }))).toBe("tooBig");
    expect(checkLogo(pngOf({ width: 0 }))).toBe("tooBig");
  });

  it("RNF-30: refuses one with more pixels than it says, or fewer", () => {
    expect(checkLogo(pngOf({ pixels: Buffer.alloc(50_000_000) }))).toBe("broken");
    expect(checkLogo(pngOf({ pixels: Buffer.alloc(17) }))).toBe("broken");
  });

  it("RNF-30: refuses pieces the device does not write: a text, a photo's data, or anything after the end", () => {
    const [head, pixels] = [headerOf({}), chunk("IDAT", deflateSync(Buffer.alloc(18)))];
    const png = (...pieces: Buffer[]): Buffer => Buffer.concat([signature, head, ...pieces]);
    for (const type of ["tEXt", "zTXt", "iTXt", "eXIf", "iCCP", "acTL", "abCD"]) {
      expect(checkLogo(png(chunk(type, Buffer.from("Zz")), pixels, end))).toBe("broken");
    }
    expect(checkLogo(png(pixels, end, pixels, end))).toBe("broken");
    expect(checkLogo(png(head, pixels, end))).toBe("broken");
    expect(checkLogo(png(pixels, chunk("IEND", Buffer.from("Zz"))))).toBe("broken");
  });

  it("RNF-30: takes each extra piece once: repeated, they would carry something", () => {
    const image = chunk("IDAT", deflateSync(Buffer.alloc(18)));
    const size = chunk("pHYs", Buffer.alloc(9));
    const png = (...pieces: Buffer[]): Buffer =>
      Buffer.concat([signature, headerOf({}), ...pieces, image, end]);
    expect(checkLogo(png(size))).toBeNull();
    expect(checkLogo(png(size, size))).toBe("broken");
  });

  it("RNF-30: refuses anything after the image's own data, in the same piece or in another", () => {
    const image = deflateSync(Buffer.alloc(18));
    const more = Buffer.from("Zz: algo escondido");
    const png = (...parts: Buffer[]): Buffer =>
      Buffer.concat([signature, headerOf({}), ...parts.map((part) => chunk("IDAT", part)), end]);
    expect(checkLogo(png(Buffer.concat([image, more])))).toBe("broken");
    expect(checkLogo(png(image, more))).toBe("broken");
    expect(checkLogo(png(image.subarray(0, 5), image.subarray(5)))).toBeNull();
  });

  it("RNF-30: refuses one cut anywhere", () => {
    for (const length of [8, 15, 30, 60, approvedLogo.length - 12, approvedLogo.length - 1]) {
      expect(checkLogo(approvedLogo.subarray(0, length))).toBe("broken");
    }
  });

  it("RNF-30: refuses one changed on the way, or with a header it does not know", () => {
    const changed = Buffer.from(approvedLogo);
    changed[200] = Number(changed[200]) ^ 1;
    expect(checkLogo(changed)).toBe("broken");
    expect(checkLogo(Buffer.concat([signature, end]))).toBe("broken");
    expect(checkLogo(Buffer.concat([signature, chunk("IHDR", Buffer.alloc(5)), end]))).toBe("broken");
    // Sixteen bits, a palette, interlaced.
    const tails = [
      [16, 6, 0, 0, 0],
      [8, 3, 0, 0, 0],
      [8, 6, 0, 0, 1],
    ];
    expect(tails.map((tail) => checkLogo(pngOf({ tail })))).toEqual(["broken", "broken", "broken"]);
  });
});
