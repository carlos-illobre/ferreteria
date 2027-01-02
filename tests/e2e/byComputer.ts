// RF-GE-19: on the computer, the window of the photo or of the scan asks which camera: here, the computer's own.
import type { Locator, Page } from "@playwright/test";

export const byComputer = (where: Page | Locator): Promise<void> =>
  where.getByRole("button", { name: "Usar la cámara de la computadora" }).click();
