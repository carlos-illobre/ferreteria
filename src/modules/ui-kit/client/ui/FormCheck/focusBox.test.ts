// @vitest-environment happy-dom
// RF-GE-14: where the cursor goes when a form cannot be saved.
import { expect, it } from "vitest";
import { focusBox } from "./focusBox";

it("RF-GE-14: to the box, or to the first answer of a group; nowhere if it is not there", () => {
  document.body.innerHTML =
    '<input id="cuil"><div id="kind"><span></span><button id="first"></button><button></button></div>';
  focusBox("cuil");
  expect(document.activeElement?.id).toBe("cuil");
  focusBox("kind");
  expect(document.activeElement?.id).toBe("first");
  focusBox("gone");
  expect(document.activeElement?.id).toBe("first");
});
