// The files the server accepts (ADR-0026, ADR-0043 §5): images already shrunk to WebP on the device and the
// suppliers' sheets (.xlsx, .xls, .csv, ADR-0025). The content says what a file is, never its declared type.
const mb = 1024 * 1024;

const ascii = (text: string): number[] => [...text].map((char) => char.charCodeAt(0));
const startsWith = (bytes: Uint8Array, signature: number[], at = 0): boolean =>
  signature.every((byte, index) => bytes[at + index] === byte);

// A CSV has no fixed signature: any text (no NUL byte) passes, and the sheet's parser judges the rest.
export const fileKinds = {
  webp: {
    contentType: "image/webp",
    maxBytes: 5 * mb,
    matches: (bytes: Uint8Array): boolean =>
      startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8),
  },
  xlsx: {
    contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    maxBytes: 20 * mb,
    matches: (bytes: Uint8Array): boolean => startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]),
  },
  xls: {
    contentType: "application/vnd.ms-excel",
    maxBytes: 20 * mb,
    matches: (bytes: Uint8Array): boolean =>
      startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
  },
  csv: {
    contentType: "text/csv",
    maxBytes: 20 * mb,
    matches: (bytes: Uint8Array): boolean => bytes.length > 0 && !bytes.includes(0),
  },
};

export type FileKind = keyof typeof fileKinds;
