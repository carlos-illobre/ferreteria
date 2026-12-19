// lineamientos «Ingreso en la computadora» [SI]: the sample phone's frame (demoFrame.ts) never reaches the server,
// nor leaves anything of the sample in the device's storage, which it shares with the page around it (the sale it
// sells would otherwise open in the real Vender of that tab). Loaded apart with the mocks (demoMocks.ts).
import { memoryStorage } from "@lib/storage/memoryStorage";

const pathOf = (input: RequestInfo | URL): string =>
  new URL(input instanceof Request ? input.url : String(input), location.href).pathname;

// The server answers nothing, as if there were no connection; its events never open.
const cutServer = (): void => {
  const fetchFromPage = window.fetch.bind(window);
  window.fetch = async (input, init) =>
    pathOf(input).startsWith("/api/") ? Promise.reject(new TypeError("sample")) : fetchFromPage(input, init);
  window.EventSource = class extends EventTarget {
    readonly readyState = 2;
    close(): void {
      // Never opened.
    }
  } as unknown as typeof EventSource;
};

// What the sample writes lasts only for the frame; it starts reading what the device has (mode, palette, motion).
const keepApart = (): void => {
  const local = memoryStorage(localStorage);
  const session = memoryStorage(sessionStorage);
  Object.defineProperty(window, "localStorage", { value: local, configurable: true });
  Object.defineProperty(window, "sessionStorage", { value: session, configurable: true });
};

export const demoApart = (): void => {
  cutServer();
  keepApart();
};
