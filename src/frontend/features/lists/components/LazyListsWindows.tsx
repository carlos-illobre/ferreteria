// CU-04 (ADR-0006): the windows of Planillas, fetched apart.
import { windowsApart } from "@domain/WindowsApart/windowsApart";

export const ListsWindows = windowsApart.of(
  () => import("./ListsWindows"),
  (file) => file.ListsWindows,
);
