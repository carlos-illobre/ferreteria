// ADR-0062 §5: one address, in ASCII, without spaces, line breaks, commas nor a name: it goes as it is in a header.
const pattern = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

export const isMailAddress = (text: string): boolean => text.length <= 254 && pattern.test(text);
