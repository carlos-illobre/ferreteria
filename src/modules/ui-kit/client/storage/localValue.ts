// What the device remembers across visits (localStorage), under the build's own prefix (storedValue).
import { storedValue } from "./storedValue";

export const localValue = storedValue(() => localStorage);
