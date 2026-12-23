// The frames of an error's stack (ADR-0052 §4, §5): the function, the file and the position of each, read from the
// formats of Chromium and Node («at fn (file:1:2)») and of Firefox and Safari («fn@file:1:2»). A line in neither
// format is left out.
export interface StackFrame {
  file: string;
  fn: string;
  line: number;
  column: number;
}

const formats = [/^\s*at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?$/, /^\s*(.*?)@(.+?):(\d+):(\d+)$/];

const frameOf = (line: string): StackFrame[] => {
  const found = formats.map((format) => format.exec(line)).find((match) => match !== null);
  if (!found) return [];
  const [, fn, file, row, column] = found;
  return [{ file: String(file), fn: fn || "<anonymous>", line: Number(row), column: Number(column) }];
};

export const stackFrames = (stack: string | undefined): StackFrame[] =>
  (stack ?? "").split("\n").flatMap(frameOf);
