// Tests only (ADR-0046): a hook run in Node, as a screen's component would.
import { Fragment, h, render, type ComponentChild, type ComponentChildren } from "preact";

// Runs a hook as a component would, without a page (Vitest runs in Node). The component draws
// nothing, so Preact touches no DOM; `around` wraps it (a store's Provider). Returns what the hook returned.
export const runHook = <T>(
  hook: () => T,
  around = (inner: ComponentChildren): ComponentChild => h(Fragment, null, inner),
): T => {
  const ran: T[] = [];
  const Probe = (): null => {
    ran.push(hook());
    return null;
  };
  render(around(h(Probe, null)), {} as Element);
  return ran[0] as T;
};
