// The check that every size of text comes from the scale, and that «Letra grande» stays in its own mode.
import assert from "node:assert/strict";
import { it } from "node:test";
import { escapesMode, hasLooseText, wrongTokens } from "./looseText.mjs";

const sheet = "src/frontend/features/x/components/X.module.css";

it("a size of text written loose is found, in a stylesheet or in a component", () => {
  assert.equal(hasLooseText(sheet, ".a { font-size: 13px; }"), true);
  assert.equal(hasLooseText(sheet, ".a { font: 600 16px/1 var(--font-display); }"), true);
  assert.equal(hasLooseText(sheet, ".a { font: 600 var(--t16)/20px var(--font); }"), true);
  assert.equal(hasLooseText(sheet, ".a { line-height: 18px; }"), true);
  assert.equal(hasLooseText("src/x/X.tsx", "<b style={{ fontSize: 12 }} />"), true);
});

it("the scale, a proportion, a comment and the diagram's drawing are not", () => {
  assert.equal(hasLooseText(sheet, ".a { font: 600 var(--t16)/1.2 var(--font); }"), false);
  assert.equal(hasLooseText(sheet, ".a { font-size: 0.62em; line-height: 1.4; }"), false);
  assert.equal(hasLooseText(sheet, "/* font-size: 13px */ .a { height: 13px; }"), false);
  assert.equal(hasLooseText("src/modules/bpmn/client/bpmnEditor.css", ".a { font-size: 12px; }"), false);
});

it("a rule of the mode that would reach the phone is found", () => {
  const rule = 'html[data-text="large"] .a { gap: 0; }';
  assert.equal(escapesMode(`@layer components { ${rule} }`), true);
  assert.equal(escapesMode(`@layer components { @media (min-width: 900px) { ${rule} } ${rule} }`), true);
  assert.equal(escapesMode(`@layer components { @media (min-width: 900px) { ${rule} } }`), false);
});

it("a token that does not measure what it says is found", () => {
  assert.deepEqual(wrongTokens("--t13: 13px; --t12-5: 12.5px; --l18: 18px;"), []);
  assert.deepEqual(wrongTokens("--t13: 14px;"), ["--t13: 14px;"]);
});
