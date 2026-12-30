// The image a data: address holds, read here: the site's Content-Security-Policy lets no request read it (ADR-0043 §3).
export const dataImage = (url: string): Blob => {
  const comma = url.indexOf(",");
  const type = url.slice("data:".length, comma).replace(/;.*/, "");
  return new Blob([Uint8Array.from(atob(url.slice(comma + 1)), (char) => char.charCodeAt(0))], { type });
};
