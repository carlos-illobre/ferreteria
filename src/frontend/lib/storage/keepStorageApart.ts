// The browser's two storages swapped, for this page only, for in-memory copies of themselves (memoryStorage): the
// page starts reading what the device has (with the build's prefix, so the same mode, palette and motion), and what
// it writes never reaches the device's storage nor the other pages that share it.
import { memoryStorage } from "./memoryStorage";

export const keepStorageApart = (): void => {
  const local = memoryStorage(localStorage);
  const session = memoryStorage(sessionStorage);
  Object.defineProperty(window, "localStorage", { value: local, configurable: true });
  Object.defineProperty(window, "sessionStorage", { value: session, configurable: true });
};
