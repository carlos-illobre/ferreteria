// RF-PN-18, RF-PN-20: puts the values in one of the host's templates («{kind} «{name}»»), in a single pass, so a name
// that holds a «{…}» of its own is said as written. A place with no value stays as it is.
export const fillText = (template: string, values: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (place, key: string) => values[key] ?? place);
