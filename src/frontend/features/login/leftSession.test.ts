// S11 NEW-17: the session the person left is nobody's until somebody signs in: only the way back from the Google this tab
// went to says so, not its address, which anyone can type.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { leftSession } from "./leftSession";

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
});
afterEach(() => vi.unstubAllGlobals());

it("S11 NEW-17: ?google=in typed by hand brings nobody back; coming back from Google does, once", () => {
  leftSession.leave("left");
  leftSession.fromGoogle("?google=in");
  expect(leftSession.isIt("left")).toBe(true);
  leftSession.toGoogle();
  leftSession.fromGoogle("?google=denied");
  leftSession.fromGoogle("?google=in");
  expect(leftSession.isIt("left")).toBe(true);
  leftSession.toGoogle();
  leftSession.fromGoogle("?google=in");
  expect([leftSession.isIt("left"), leftSession.which()]).toEqual([false, null]);
});
