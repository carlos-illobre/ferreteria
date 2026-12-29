// The check that every box of a date is the kit's, with its calendar.
import assert from "node:assert/strict";
import { it } from "node:test";
import { makesDateBox } from "./dateBoxes.mjs";

const form = "src/frontend/features/x/components/XForm.tsx";

it("a box of its own for a day or a month is found, and so is the browser's", () => {
  assert.equal(makesDateBox(form, '<Input placeholder="dd/mm/aaaa" />'), true);
  assert.equal(makesDateBox(form, 'const looks = { placeholder: "mm/aaaa" };'), true);
  assert.equal(makesDateBox(form, '<Input placeholder="DD-MM-AA" />'), true);
  assert.equal(makesDateBox(form, '<input type="date" />'), true);
  assert.equal(makesDateBox(form, '<input type={"month"} />'), true);
});

it("the kit's box, a comment and a test are not", () => {
  assert.equal(makesDateBox("src/modules/ui-kit/client/ui/Calendar/dateKinds.ts", '"dd/mm/aaaa"'), false);
  assert.equal(makesDateBox(form, "// An ISO day as dd/mm/yyyy.\n<DateInput />"), false);
  assert.equal(makesDateBox("src/x.test.ts", '"dd/mm/aaaa"'), false);
});
