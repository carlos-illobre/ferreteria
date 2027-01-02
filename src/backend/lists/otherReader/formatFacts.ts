// RF-LP-12 RF-LP-22 ADR-0067 §5: what a cell's format does to the number that is seen, said so that two libraries that write the same format another
// way («m/d/yy», «mm-dd-yy») say the same: its currency, its decimals, whether it is a date, a percentage or is shown divided.
const quoted = /"([^"]*)"|\\(.)|\[\$([^\]-]*)[^\]]*\]/g;
const marks = /u\$s|us\$|usd|u\$d|€|eur|r\$|brl|£|gbp|\$/i;

const textsIn = (format: string): string =>
  [...format.matchAll(quoted)].map((found) => found.slice(1).find((text) => text !== undefined)).join("");

const lengthOf = (pattern: RegExp, shape: string): number => pattern.exec(shape)?.[1]?.length ?? 0;

// Without texts, colours nor what it leaves blank; negative numbers and zeros have their own, after «;».
const shapeOf = (format: string): string =>
  format
    .replace(quoted, "")
    .replace(/\[[^\]]*\]|[_*]./g, "")
    .replace(/;.*$/s, "")
    .trim();

export const formatFacts = (format: string): string => {
  const shape = shapeOf(format);
  if (/^(?:general|@|)$/i.test(shape)) return "";
  if (/[dmyhs]/i.test(shape)) return "date";
  const [currency = ""] = marks.exec(textsIn(format) + shape) ?? [];
  const decimals = lengthOf(/\.([0#?]+)/, shape);
  // Shown in thousands, and with zeros in front.
  const [scale, zeros] = [lengthOf(/(,+)(?=\.|[^0#?,.]|$)/, shape), lengthOf(/^(0{2,})/, shape)];
  return JSON.stringify([currency.toLowerCase(), decimals, shape.split("%").length - 1, scale, zeros]);
};
