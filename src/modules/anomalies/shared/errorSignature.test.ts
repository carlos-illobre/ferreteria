// RF-AN-05: an error is grouped by where it failed. The screen's signature is the screen, the name and the message
// with its numbers as «#», the same on both sides and without lines; the server's, where, the name and the first 3
// functions, without lines. The frames are read from the stacks of Chromium, Node, Firefox and Safari.
import { describe, expect, it } from "vitest";
import { screenSignature, serverSignature } from "./errorSignature";
import { redactText } from "./redactText";
import { stackFrames } from "./stackFrames";

describe("screenSignature", () => {
  const report = { screen: "/product/:id", name: "TypeError", message: "Item 3 of 12 is undefined" };

  it("RF-AN-05: the screen, the name and the message with its numbers as «#»", () => {
    expect(screenSignature(report)).toBe("/product/:id|TypeError|Item # of # is undefined");
    expect(screenSignature({ ...report, message: "Item 4 of 13 is undefined" })).toBe(
      screenSignature(report),
    );
    expect(screenSignature({ ...report, screen: "/sell" })).not.toBe(screenSignature(report));
  });

  it("RF-AN-05: the server gets the same one after passing redactText again", () => {
    const sent = { ...report, message: redactText('Bad "Juan" with 12345', 300) };
    expect(screenSignature({ ...sent, message: redactText(sent.message, 300) })).toBe(screenSignature(sent));
  });
});

describe("serverSignature", () => {
  it("RF-AN-05: where, the name and only the first 3 functions", () => {
    expect(serverSignature("POST /api/sell/charge", "TypeError", ["charge", "total", "round", "main"])).toBe(
      "POST /api/sell/charge|TypeError|charge|total|round",
    );
    expect(serverSignature("daily: lateOrders", "Error", [])).toBe("daily: lateOrders|Error");
  });
});

describe("stackFrames", () => {
  it("ADR-0052 §4: reads Node and Chromium frames, with and without a function", () => {
    const stack = [
      "TypeError: x is undefined",
      "    at charge (/srv/app/dist/server.js:10:5)",
      "    at async Promise.all (index 0)",
      "    at file:///srv/app/dist/main.js:3:9",
    ].join("\n");
    expect(stackFrames(stack)).toEqual([
      { fn: "charge", file: "/srv/app/dist/server.js", line: 10, column: 5 },
      { fn: "<anonymous>", file: "file:///srv/app/dist/main.js", line: 3, column: 9 },
    ]);
  });

  it("ADR-0052 §5: reads Firefox and Safari frames; without a stack, none", () => {
    expect(
      stackFrames("render@https://ejemplo.com/assets/index-a1.js:1:200\n@https://ejemplo.com/a.js:2:3"),
    ).toEqual([
      { fn: "render", file: "https://ejemplo.com/assets/index-a1.js", line: 1, column: 200 },
      { fn: "<anonymous>", file: "https://ejemplo.com/a.js", line: 2, column: 3 },
    ]);
    expect(stackFrames(undefined)).toEqual([]);
  });
});
