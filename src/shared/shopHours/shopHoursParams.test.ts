// The shop's hours in param (RF-CF-04): two values per day, in minutes; what is not valid reads as closed.
import { describe, expect, it } from "vitest";
import * as v from "valibot";
import { saveShopHoursSchema } from "./schemas";
import { initialShopHours } from "./shopHours";
import { shopHoursOf, shopHoursParamIds, shopHoursParams } from "./shopHoursParams";

describe("the shop's hours in param", () => {
  it("RF-CF-04: nothing stored gives the initial hours, Monday to Friday from 9 to 17", () => {
    expect(shopHoursOf({})).toEqual(initialShopHours);
  });

  it("RF-CF-04: a closed day stores 0 and 0, and reads back as closed", () => {
    const hours = [null, ...initialShopHours.slice(1)];
    const params = shopHoursParams(hours);
    expect(params).toMatchObject({ shopOpens0: 0, shopCloses0: 0, shopOpens1: 540, shopCloses1: 1020 });
    expect(shopHoursOf(params)).toEqual(hours);
    expect(Object.keys(params)).toEqual(shopHoursParamIds);
  });

  it("RF-CF-04: a stored day out of its range reads as closed", () => {
    expect(shopHoursOf({ shopOpens0: 600, shopCloses0: 540 })[0]).toBeNull();
    expect(shopHoursOf({ shopOpens0: 545 })[0]).toBeNull();
  });

  it.each([
    ["RF-CF-04: the initial hours", { days: initialShopHours }, true],
    ["RF-CF-04: six days", { days: initialShopHours.slice(1) }, false],
    [
      "RF-CF-04: closing before opening",
      { days: [{ opens: 600, closes: 540 }, ...initialShopHours.slice(1)] },
      false,
    ],
    [
      "RF-CF-04: closing when it opens",
      { days: [{ opens: 600, closes: 600 }, ...initialShopHours.slice(1)] },
      false,
    ],
    [
      "RF-CF-04: off the half hours",
      { days: [{ opens: 545, closes: 600 }, ...initialShopHours.slice(1)] },
      false,
    ],
    ["RF-CF-04: after 23:30", { days: [{ opens: 600, closes: 1440 }, ...initialShopHours.slice(1)] }, false],
    [
      "RF-CF-04: before midnight",
      { days: [{ opens: -30, closes: 600 }, ...initialShopHours.slice(1)] },
      false,
    ],
  ])("%s", (_case, body, isValid) => {
    expect(v.is(saveShopHoursSchema, body)).toBe(isValid);
  });
});
