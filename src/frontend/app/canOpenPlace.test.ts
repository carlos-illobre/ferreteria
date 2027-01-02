// RF-US-22, RF-TE-27: which screens' shortcuts a person sees follows what opens them in the menu.
import { afterEach, expect, it, vi } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { keyTable } from "@domain/Shortcuts/keyTable";
import { canOpenPlace } from "./canOpenPlace";

// The routes load the screens, which need a page: here, only what they say of a list.
vi.mock("./screens", () => ({
  screens: [
    { id: "customer", parent: "customers" },
    { id: "payslip", parent: "payslips" },
    { id: "sell" },
    { id: "settings" },
  ],
}));

afterEach(() => {
  myPermissions.value = null;
});

it("RF-US-22: a screen by its entry, one opened from a list by its list's, and one without entry", () => {
  myPermissions.value = new Set(["customers.view"]);
  expect(["customers", "customer", "sell", "settings", "shortcuts"].filter(canOpenPlace)).toEqual([
    "customers",
    "customer",
    "settings",
    "shortcuts",
  ]);
});

it("RF-TE-27, RF-EM-07: whoever has nothing opens, of the screens with shortcuts, only Sugerencias", () => {
  myPermissions.value = new Set();
  const places = keyTable.map(({ id }) => id).filter((id) => !["app", "product", "order"].includes(id));
  expect(places.filter(canOpenPlace)).toEqual(["feedback"]);
});
