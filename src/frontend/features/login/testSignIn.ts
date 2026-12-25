// Tests only (ADR-0046): runs a hook of Ingreso as the screen does, at the site's address with the given query and without a
// page; keeps its latest answer, where it sent the user, and how to take it off the screen.
// Loaded beforehand: the code is drawn as soon as it comes, also with fake timers.
import "uqr";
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
  const location = { url: "/", path: "/", query, route } as unknown as ReturnType<typeof useLocation>;
  const Probe = (): null => {
    ran.push(hook());
    return null;
  };
  const container = {} as Element;
  render(h(LocationProvider.ctx.Provider, { value: location }, h(Probe, null)), container);
  return { latest: () => ran[ran.length - 1] as T, route, unmount: () => render(null, container) };
};

// A fake page: Ingreso in sight, with a localStorage and a sessionStorage, so what the device and the tab remember last
// the test.
export const fakePage = (): void => {
  for (const name of ["localStorage", "sessionStorage"]) {
    const kept = new Map<string, string>();
    vi.stubGlobal(name, {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
      removeItem: (key: string) => kept.delete(key),
    });
  }
  // Ingreso's own page, in sight.
  vi.stubGlobal("location", new URL("https://ferrebress.ejemplo.com/"));
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "visible" }));
  const page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal("removeEventListener", page.removeEventListener.bind(page));
};
