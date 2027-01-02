// RNF-30 ADR-0067 §8: a supplier's file read, settled and checked in the process apart, with its own memory and its own time.
import bookCode from "@backend/app/bookReader.cjs?raw";
import type { BookLimits } from "@backend/app/readBook";
import { sheetApart, type SheetFileKind } from "@backend/app/sheetApart";
import { sheetLimits } from "@backend/app/sheetLimits";
import viewCode from "@backend/app/viewReader.cjs?raw";
import { codeTitlesOf } from "./codeTitles";
import type { SheetJobAnswer, SheetJobInput } from "./jobTypes";
import rawCode from "../otherReader/rawCells.cjs?raw";
import type { WriterSample } from "../writer/writerSample";
import jobCode from "./jobs.ts?apart";
import readerCode from "./sheetJobReader.cjs?raw";

// Each script with its own names; the view's changes how SheetJS reads, so it is not run before the book is read.
const code = `
${rawCode}
const readBookSheet = (() => { ${bookCode}; return globalThis.readSheet; })();
const openView = () => { ${viewCode}; return globalThis.readSheet; };
${readerCode}`;

const limitsFor = ({ recipes }: SheetJobInput): BookLimits => ({
  ...sheetLimits,
  codeTitles: codeTitlesOf(recipes),
});

export const readApart = (
  bytes: Uint8Array,
  kind: SheetFileKind,
  input: SheetJobInput,
): Promise<SheetJobAnswer> =>
  sheetApart<SheetJobAnswer>({
    ...{ code, bytes, kind, more: { code: jobCode, task: "read", input } },
    limits: limitsFor(input),
  });

// What the AI that writes the recipes gets of a sheet (writerSample.ts).
export const sampleApart = (
  bytes: Uint8Array,
  kind: SheetFileKind,
  fileName: string,
): Promise<WriterSample> =>
  sheetApart<WriterSample>({
    ...{ code, bytes, kind, more: { code: jobCode, task: "sample", input: fileName } },
    limits: { ...sheetLimits, codeTitles: codeTitlesOf([]) } as BookLimits,
  });
