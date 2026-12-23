// RF-CF-09, ADR-0048 §6: whoever follows the shop's hours hears each change once, however many times it listened.
import { expect, it, vi } from "vitest";
import { shopHoursChanged } from "./shopHoursChanged";

it("RF-CF-09: a change of the shop's hours reaches each listener once", () => {
  const listener = vi.fn();
  shopHoursChanged.listen(listener);
  shopHoursChanged.listen(listener);
  shopHoursChanged.emit();
  expect(listener).toHaveBeenCalledTimes(1);
});
