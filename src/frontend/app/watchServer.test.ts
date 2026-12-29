// ADR-0060 §7: a build that can go on without the server follows whether it answers; any other listens to nothing.
import { afterEach, expect, it, vi } from "vitest";
import { httpSettings } from "@lib/http/httpSettings";
import { serverContact } from "@domain/Offline/serverContact";
import { watchServer } from "./watchServer";

afterEach(() => {
  vi.unstubAllEnvs();
  httpSettings.contact = null;
});

it.each([
  ["", null, 0],
  ["1", serverContact, 1],
])("with VITE_OFFLINE %j", (value, contact, listeners) => {
  vi.stubEnv("VITE_OFFLINE", value);
  const page = { addEventListener: vi.fn() };
  watchServer(page as unknown as Window);
  expect(httpSettings.contact).toBe(contact);
  expect(page.addEventListener).toHaveBeenCalledTimes(listeners);
});
