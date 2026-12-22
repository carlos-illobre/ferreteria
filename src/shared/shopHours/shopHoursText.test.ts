// The shop's hours in words (RF-CF-04, ADR-0048 §11.10): the notice says the value before and after.
import { describe, expect, it } from "vitest";
import { initialShopHours, type ShopHours } from "./shopHours";
import { shopHoursText } from "./shopHoursText";

const day = (opens: number, closes: number) => ({ opens, closes });

describe("shopHoursText", () => {
  it.each<[string, ShopHours, string]>([
    ["RF-CF-04: the initial hours", initialShopHours, "lunes a viernes de 9 a 17"],
    [
      "RF-CF-04: Saturday with other hours",
      [...initialShopHours.slice(0, 5), day(540, 780), null],
      "lunes a viernes de 9 a 17 y sábado de 9 a 13",
    ],
    [
      "RF-CF-04: two days and half hours",
      [day(510, 1050), day(510, 1050), null, null, day(600, 720), null, day(600, 720)],
      "lunes y martes de 8:30 a 17:30, viernes de 10 a 12 y domingo de 10 a 12",
    ],
    ["RF-CF-04: no day open", [null, null, null, null, null, null, null], "cerrado todos los días"],
  ])("%s", (_case, hours, text) => {
    expect(shopHoursText(hours)).toBe(text);
  });
});
