// The files the server accepts (ADR-0026, ADR-0043 §5): images already shrunk to WebP on the device, the
// suppliers' sheets (.xlsx, .xls, .csv, ADR-0025) and process diagrams (.bpmn, ADR-0051 §4), each up to its size in
// securityLimits. The content says what a file is, never its declared type.
import { securityLimits } from "@shared/security/securityLimits";

const { photoBytes, sheetBytes, diagramBytes } = securityLimits;

const ascii = (text: string): number[] => [...text].map((char) => char.charCodeAt(0));
const startsWith = (bytes: Uint8Array, signature: number[], at = 0): boolean =>
  signature.every((byte, index) => bytes[at + index] === byte);

// A CSV has no fixed signature: any text (no NUL byte) passes, and the sheet's parser judges the rest.
export const fileKinds = {
  webp: {
    contentType: "image/webp",
    maxBytes: photoBytes,
    matches: (bytes: Uint8Array): boolean =>
      startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8),
  },
  xlsx: {
    contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    maxBytes: sheetBytes,
    matches: (bytes: Uint8Array): boolean => startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]),
  },
  xls: {
    contentType: "application/vnd.ms-excel",
    maxBytes: sheetBytes,
    matches: (bytes: Uint8Array): boolean =>
      startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
  },
  csv: {
    contentType: "text/csv",
    maxBytes: sheetBytes,
    matches: (bytes: Uint8Array): boolean => bytes.length > 0 && !bytes.includes(0),
  },
  // A text that starts with «<», or with its UTF-8 BOM; the BPMN reader judges the rest (ADR-0051 §6).
  bpmn: {
    contentType: "application/vnd.bpmn+xml",
    maxBytes: diagramBytes,
    matches: (bytes: Uint8Array): boolean =>
      (startsWith(bytes, ascii("<")) || startsWith(bytes, [0xef, 0xbb, 0xbf, 0x3c])) && !bytes.includes(0),
  },
};

export type FileKind = keyof typeof fileKinds;

// What saveFile stores in data/files: a diagram never is a file there, it lives in the database (ADR-0051 §8).
export type StoredFileKind = Exclude<FileKind, "bpmn">;
export const storedFileKinds = (Object.keys(fileKinds) as FileKind[]).filter(
  (kind): kind is StoredFileKind => kind !== "bpmn",
);
