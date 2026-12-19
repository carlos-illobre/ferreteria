// RNF-29: the tests' decompression bomb: a .xlsx of a few KB whose one file unpacks to 5 MB (over 100 times its size).
import { CFB } from "xlsx";

export const zipBomb = (): Uint8Array => {
  const bomb = CFB.utils.cfb_new({ type: "zip" } as never);
  CFB.utils.cfb_add(bomb, "xl/sharedStrings.xml", Buffer.alloc(5_000_000, "x"));
  return new Uint8Array(CFB.write(bomb, { fileType: "zip", compression: true, type: "buffer" }) as Buffer);
};
