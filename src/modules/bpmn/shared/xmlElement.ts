// One XML element as indented lines, for writeBpmn (ADR-0051 §2). Attributes keep their order; an empty or missing
// value is left out. Attribute values escape quotes and line breaks, and text escapes markup, so any name is
// written as plain text and read back the same.
type XmlAttributes = Record<string, string | number | undefined>;

const escapes = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "\n": "&#10;",
  "\r": "&#13;",
  "\t": "&#9;",
} as const;

const escaped = (text: string, pattern: RegExp): string =>
  text.replace(pattern, (char) => escapes[char as keyof typeof escapes]);

const attributes = (attrs: XmlAttributes): string =>
  Object.entries(attrs)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([name, value]) => ` ${name}="${escaped(String(value), /[&<>"\n\r\t]/g)}"`)
    .join("");

// children: the lines of the child elements, or the element's text.
export const xmlElement = (
  name: string,
  attrs: XmlAttributes,
  children: string[] | string = [],
): string[] => {
  const open = `<${name}${attributes(attrs)}`;
  if (typeof children === "string") return [`${open}>${escaped(children, /[&<>\r]/g)}</${name}>`];
  return children.length
    ? [`${open}>`, ...children.map((line) => `  ${line}`), `</${name}>`]
    : [`${open} />`];
};
