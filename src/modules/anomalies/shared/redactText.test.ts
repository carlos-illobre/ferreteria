// RF-AN-05: an error message keeps no personal data nor secrets: emails, web addresses, long numbers and quoted text
// become «…»; it is cut to its limit and passing it twice changes nothing.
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
    ["nothing to hide", "Cannot read properties of undefined", "Cannot read properties of undefined"],
  ])("RF-AN-05: %s", (_, text, kept) => {
    expect(redactText(text, 300)).toBe(kept);
  });

  it("RF-AN-05: it cuts to the limit after hiding, and passing it again changes nothing", () => {
    const once = redactText(`"secret" ${"x".repeat(400)} 99999`, 300);
    expect(once).toHaveLength(300);
    expect(once.startsWith('"…" x')).toBe(true);
    expect(redactText(once, 300)).toBe(once);
  });
});
