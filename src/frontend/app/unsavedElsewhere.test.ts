// S11 NEW-7: the person hears, where they left, what another tab could not save; nobody else does.
import { afterEach, expect, it } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { unsavedElsewhere } from "./unsavedElsewhere";

const FAILED = "No se pudo guardar el cobro de $ 95.000";
const texts = (): string[] => toastList.value.map(({ text }) => text);

afterEach(() => (toastList.value = []));

it("S11 NEW-7: said only on the tab where they left, until somebody comes in; it cannot be sent from here", async () => {
  unsavedElsewhere.tell([FAILED]);
  expect(texts()).toEqual([]);
  unsavedElsewhere.expect();
  unsavedElsewhere.tell([FAILED]);
  expect(texts()).toEqual([FAILED]);
  expect(await toastList.value[0]?.failure?.onRetry()).toBe(false);
  unsavedElsewhere.forget();
  unsavedElsewhere.tell([FAILED]);
  expect(texts()).toEqual([]);
});
