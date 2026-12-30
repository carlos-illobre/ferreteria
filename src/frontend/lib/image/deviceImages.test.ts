// RF-IN-11, RF-CC-01, ADR-0043 §3: an image made or picked on the device is read without a request, which the site's
// Content-Security-Policy would block: a blob: address from the ones kept, a data: one from itself.
import { expect, it } from "vitest";
import { dataImage } from "./dataImage";
import { localImages } from "./localImages";

it("RF-IN-11: the image behind an address made here; none behind another", () => {
  const image = new Blob(["photo"], { type: "image/webp" });
  expect(localImages.get(localImages.add(image))).toBe(image);
  expect(localImages.get("/api/files/a.webp")).toBeUndefined();
});

it("RF-CC-01: the image a data: address holds, with its type", async () => {
  const image = dataImage(`data:image/png;base64,${btoa("\u0089PNG")}`);
  expect([image.type, [...new Uint8Array(await image.arrayBuffer())]]).toEqual([
    "image/png",
    [0x89, 0x50, 0x4e, 0x47],
  ]);
});
