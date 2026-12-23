// What this tab remembers until it closes (sessionStorage), under the build's own prefix (storedValue).
import { storedValue } from "./storedValue";

export const sessionValue = storedValue(() => sessionStorage);
