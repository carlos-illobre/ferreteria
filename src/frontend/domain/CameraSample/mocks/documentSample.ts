// ADR-0035 (mocks mode): the simulated camera in front of a written sheet, standing for any document.
import { localImages } from "@lib/image/localImages";
import type { documentSample as deviceSample } from "../documentSample";
import { isDeviceCamera } from "./isDeviceCamera";

const lines = [14, 20, 26, 32, 38].map((y) => `<rect x="12" y="${y}" width="24" height="2" fill="#bdb7aa"/>`);
const scene =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true">' +
  `<rect x="8" y="4" width="32" height="40" rx="2" fill="#fbfaf7"/>${lines.join("")}</svg>`;

export const documentSample: typeof deviceSample = () =>
  isDeviceCamera()
    ? null
    : { scene, photo: localImages.add(new Blob([scene], { type: "image/svg+xml" })), code: "" };
