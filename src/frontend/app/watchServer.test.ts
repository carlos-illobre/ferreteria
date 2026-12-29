// ADR-0060 §7: a build that can go on without the server follows whether it answers; any other listens to nothing.
import { afterEach, expect, it, vi } from "vitest";
import { httpSettings } from "@lib/http/httpSettings";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { offlineSales } from "@domain/Offline/offlineSales";
import { serverContact } from "@domain/Offline/serverContact";
import { watchServer } from "./watchServer";

vi.mock("./watchLimit", () => ({ watchLimit: () => () => undefined }));

afterEach(() => {
  vi.unstubAllEnvs();
  httpSettings.contact = null;
});

it.each([
  ["", null, 0],
  ["1", serverContact, 3],
])("with VITE_OFFLINE %j", (value, contact, listeners) => {
  vi.stubEnv("VITE_OFFLINE", value);
  const page = { addEventListener: vi.fn() };
  const stop = watchServer(page as unknown as Window);
  expect(httpSettings.contact).toBe(contact);
  expect(page.addEventListener).toHaveBeenCalledTimes(listeners);
  stop();
});

it("RF-SC-13: what waits goes as soon as the server answers again, once", () => {
  vi.stubEnv("VITE_OFFLINE", "1");
  const send = vi.spyOn(offlineSales, "send").mockResolvedValue();
  const stop = watchServer({ addEventListener: vi.fn() } as unknown as Window);
  send.mockClear();
  serverContact.onSilence();
  serverContact.onSilence();
  expect(send).not.toHaveBeenCalled();
  serverContact.onAnswer(null);
  serverContact.onAnswer(null);
  expect(send).toHaveBeenCalledOnce();
  stop();
});

it("RF-SC-07: from the cut on, and back at this tab, the band follows the key this tab really has", () => {
  vi.stubEnv("VITE_OFFLINE", "1");
  vi.spyOn(offlineSales, "send").mockResolvedValue();
  const check = vi.spyOn(offlineDevice, "check").mockResolvedValue();
  const page = new EventTarget();
  const stop = watchServer(page as unknown as Window);
  serverContact.onAnswer(null);
  check.mockClear();
  serverContact.onSilence();
  expect(check).toHaveBeenCalledOnce();
  page.dispatchEvent(new Event("visibilitychange"));
  expect(check).toHaveBeenCalledTimes(2);
  serverContact.onAnswer(null);
  page.dispatchEvent(new Event("visibilitychange"));
  expect(check).toHaveBeenCalledTimes(2);
  stop();
});
