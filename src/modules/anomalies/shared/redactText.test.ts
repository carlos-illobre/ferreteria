// RF-AN-05: an error message keeps no personal data nor secrets: emails, addresses, long numbers, keys and quoted
// text become «…»; it is cut to its limit and passing it twice changes nothing.
import { describe, expect, it } from "vitest";
import { redactText } from "./redactText";

describe("redactText", () => {
  it.each([
    ["an email", "No user usuario1@ejemplo.com found", "No user … found"],
    ["a web address", "Failed to fetch https://ejemplo.com/api/x?id=7 now", "Failed to fetch … now"],
    ["an address without scheme", "Blocked www.ejemplo.com/x", "Blocked …"],
    ["a number of 4 digits or more", "Order 12345 of item 7 at 2026", "Order … of item 7 at …"],
    [
      "double-quoted text",
      'Unexpected token in JSON "Juan Pérez" at position 3',
      'Unexpected token in JSON "…" at position 3',
    ],
    ["an email inside quotes", 'UNIQUE failed: "usuario1@ejemplo.com"', 'UNIQUE failed: "…"'],
    ["double-quoted text left open", 'Unexpected end of "Juan Pérez', 'Unexpected end of "…"'],
    ["a quote escaped inside", 'Bad "Juan \\"el\\" Pérez" here', 'Bad "…" here'],
    ["single-quoted text", "ENOENT: open '/data/O'Brien.webp' failed", "ENOENT: open '…' failed"],
    ["single-quoted text left open", "Unexpected 'Juan Pérez", "Unexpected '…'"],
    ["text between backticks", "Invalid `Juan Pérez` here", 'Invalid "…" here'],
    [
      "but not an apostrophe",
      "It can't read the sheet, it isn't there",
      "It can't read the sheet, it isn't there",
    ],
    [
      "nor the property's name",
      "Cannot read properties of undefined (reading 'total')",
      "Cannot read properties of undefined (reading 'total')",
    ],
    ["an address with a query", "No route /customer?name=juan here", "No route … here"],
    ["an address with an id", "No /api/order/019b2c1e-7a00-7c3e-9d2f-1a2b3c4d5e6f here", "No … here"],
    ["a key or a token", "Bad token ghp_aB3dE5fG7hI9jK1lM3nO5p sent", "Bad token … sent"],
    ["a phone, a document, an IP address", "11 4567-8901, 30.123.456 or 10.0.0.12", "… or …"],
    [
      "S5 UI-2: the quotes inside what JSON.parse read",
      `Unexpected token 'J', "["Ana Diaz",Juan]" is not valid JSON`,
      `Unexpected token '…', "…" is not valid JSON`,
    ],
    ["S5 UI-2: everything between two quoted texts", 'No "Ana" ni Juan "Diaz" here', 'No "…" here'],
    ["S5 SRV-8: typographic quotes", "“Juan Pérez” already exists", '"…" already exists'],
    ["S5 SRV-8: angle quotes left open", "Client «Juan Pérez", 'Client "…"'],
    ["S5 SRV-8: single typographic quotes", "No ‘Juan Pérez’ here", "No '…' here"],
    ["S5 SRV-8: single typographic quotes left open", "No ‘Juan Pérez", "No '…'"],
    ["S5 SRV-8: an email with accents", "to josé.pérez@ferretería.com.ar now", "to … now"],
    ["S5 SRV-8: an email encoded or with spaces", "a%40ejemplo.com, ana @ ejemplo.com", "…, …"],
    ["S5 SRV-8: a number with other separators", "DNI 12'345'678, CUIT 20–12345678–9", "DNI …, CUIT …"],
    ["S5 SRV-8: a key by how it starts", "sk-ant-abc GOCSPX-abcdefgh Bearer abc.def", "… … …"],
    ["S5 SRV-8: 32 letters without a digit", `key ${"abcdefgH".repeat(4)} sent`, "key … sent"],
    ["S5 SRV-8: an IPv6 address", "from fe80::a:b now", "from … now"],
    [
      "S5 SRV-8: a path of the server or of Windows",
      "open /home/juan/datos.db or C:\\Juan\\a.txt",
      "open … or …",
    ],
    ["S5 UI-3: the characters that turn the text around", "factura\u202egnp.exe", "facturagnp.exe"],
    [
      "a function's name",
      "e.getBoundingClientRect is not a function",
      "e.getBoundingClientRect is not a function",
    ],
    ["nothing to hide", "Cannot read properties of undefined", "Cannot read properties of undefined"],
  ])("RF-AN-05: %s", (_, text, kept) => {
    expect(redactText(text, 300)).toBe(kept);
  });

  it("RF-AN-05: of an endless message it reads only the start, and the word it cuts goes too", () => {
    const kept = redactText(`${"no ".repeat(665)}usuario1@ejemplo.com ${"a".repeat(1_000_000)}`, 3000);
    expect(kept).toBe("no ".repeat(665));
  });

  it("RF-AN-05: it cuts to the limit after hiding, and passing it again changes nothing", () => {
    const once = redactText(`"secret" ${"no ".repeat(200)} 99999`, 300);
    expect(once).toHaveLength(300);
    expect(once.startsWith('"…" no')).toBe(true);
    expect(redactText(once, 300)).toBe(once);
  });
});
