// RF-GE-19 ADR-0006: the window of a document's photo, out of the first load.
import { windowsApart } from "../WindowsApart/windowsApart";

export const LazyDocumentPhoto = windowsApart.of(
  () => import("./DocumentPhoto"),
  (file) => file.DocumentPhoto,
);
