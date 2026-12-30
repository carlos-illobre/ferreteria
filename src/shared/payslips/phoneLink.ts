// RF-RS-67 ADR-0063: the address in the QR that links an employee's phone, and how the page tells it from a receipt's. site: with its last «/». The code goes after the «#», which no browser
// sends to a server.
const mark = "vincular=";

export const phoneLink = {
  mark,
  of: (site: string, code: string): string => `${site}recibo#${mark}${code}`,
};
