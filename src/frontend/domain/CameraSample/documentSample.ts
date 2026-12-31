// ADR-0035: a document is photographed with the device's camera, so there is no sample; mocks mode puts
// mocks/documentSample.ts in its place.
import type { CameraSample } from "./CameraSample";

export const documentSample: () => CameraSample | null = () => null;
