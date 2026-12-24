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
    ["text between backticks", "Invalid `Juan Pérez` and `Ana", "Invalid `…` and `…`"],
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
    ["a phone, a document, an IP address", "11 4567-8901, 30.123.456 or 10.0.0.12", "…, … or …"],
    ["nothing to hide", "Cannot read properties of undefined", "Cannot read properties of undefined"],
  ])("RF-AN-05: %s", (_, text, kept) => {
    expect(redactText(text, 300)).toBe(kept);
  });

  it("RF-AN-05: of an endless message it reads only the start, and the word it cuts goes too", () => {
    const kept = redactText(`${"no ".repeat(665)}usuario1@ejemplo.com ${"a".repeat(1_000_000)}`, 3000);
    expect(kept).toBe("no ".repeat(665));
  });

  it("RF-AN-05: it cuts to the limit after hiding, and passing it again changes nothing", () => {
    const once = redactText(`"secret" ${"x".repeat(400)} 99999`, 300);
    expect(once).toHaveLength(300);
    expect(once.startsWith('"…" x')).toBe(true);
    expect(redactText(once, 300)).toBe(once);
  });
});
