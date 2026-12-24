// RF-CF-21 RF-US-12 (S7 UI-4): in preproduction the tab, its icon and the app to install are its own.
import { expect, it } from "vitest";
import { lookOf } from "./installationLook";

const usual = { title: "Ferrebress", manifest: "/manifest.webmanifest", icon: null };

it.each([
  [
    "preproduction",
    {
      title: "Preproducción · Ferrebress",
      manifest: "/manifest-preproduccion.webmanifest",
      icon: "/icon-preproduccion-192.png",
    },
  ],
  ["usual", usual],
  ["unknown", { ...usual, title: "Atención · Ferrebress" }],
  [null, usual],
] as const)("S7 UI-4: %s has its own title, app to install and icon", (band, look) => {
  expect(lookOf(band)).toEqual(look);
});
