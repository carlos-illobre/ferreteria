// @vitest-environment happy-dom
// RF-RS-47: the amounts of Recibos de sueldo start hidden, and showing them there changes nothing in the other screens.
import { expect, it } from "vitest";
import { privacy } from "@lib/privacy/privacy";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { sectionPrivacy } from "./sectionPrivacy";

const isHidden = (): boolean => privacy.isPrivate.value;
const remembered = (): string | null => localValue.read("app-private");

it("RF-RS-47: they are hidden each time the section opens, and the eye goes back to how it was", () => {
  sectionPrivacy.leave("/sell");
  expect(isHidden()).toBe(false);
  sectionPrivacy.enter();
  expect(isHidden()).toBe(true);
  // Shown by the person, they stay so from one of its screens to another.
  privacy.toggle();
  sectionPrivacy.leave("/pay-scale");
  sectionPrivacy.enter();
  expect(isHidden()).toBe(false);
  sectionPrivacy.leave("/sell");
  sectionPrivacy.enter();
  expect(isHidden()).toBe(true);
  // Costos fijos, the tab beside it, is another screen: it does not see what was shown here.
  privacy.toggle();
  sectionPrivacy.leave("/expenses");
  sectionPrivacy.enter();
  expect(isHidden()).toBe(true);
  sectionPrivacy.leave("/employee-of-the-month");
  expect(isHidden()).toBe(false);
});

it("RF-RS-47: showing them in the section is not remembered: closing the page there leaves the others hidden", () => {
  privacy.toggle();
  expect([isHidden(), remembered()]).toEqual([true, "1"]);
  sectionPrivacy.enter();
  privacy.toggle();
  expect([isHidden(), remembered()]).toEqual([false, "1"]);
  sectionPrivacy.leave("/sell");
  expect([isHidden(), remembered()]).toEqual([true, "1"]);
});
