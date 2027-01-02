// RF-LP-02 (ADR-0006): the window of «Rehacer la receta», fetched apart.
import { windowsApart } from "@domain/WindowsApart/windowsApart";

export const RedoRecipe = windowsApart.of(
  () => import("./RedoRecipe"),
  (file) => file.RedoRecipe,
);
