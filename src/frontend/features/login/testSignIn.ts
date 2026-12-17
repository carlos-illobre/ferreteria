// Tests only (ADR-0046): runs a hook of Ingreso as the screen does, at /login with the given query and without a
// page; keeps its latest answer, where it sent the user, and how to take it off the screen.
import { h, render } from "preact";
import { LocationProvider, type useLocation } from "preact-iso";
import { vi } from "vitest";

export interface TestHook<T> {
  latest: () => T;
  route: ReturnType<typeof vi.fn>;
  unmount: () => void;
}

export const testHook = <T>(hook: () => T, query: Record<string, string> = {}): TestHook<T> => {
  const ran: T[] = [];
  const route = vi.fn();
  const location = { url: "/login", path: "/login", query, route } as unknown as ReturnType<
    typeof useLocation
  >;
  const Probe = (): null => {
    ran.push(hook());
    return null;
  };
  const container = {} as Element;
  render(h(LocationProvider.ctx.Provider, { value: location }, h(Probe, null)), container);
  return { latest: () => ran[ran.length - 1] as T, route, unmount: () => render(null, container) };
};

// A fake localStorage, so what the device remembers lasts the test.
export const fakeStorage = (): void => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  });
};
