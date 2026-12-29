// RF-GE-13: goes inside LocationProvider: whoever changes the screen, from anywhere, does it through guardHistory.
import type { ComponentChildren, JSX } from "preact";
import { useLayoutEffect, useMemo } from "preact/hooks";
import { LocationProvider, useLocation } from "preact-iso";
import { guardHistory } from "./guardHistory";

const pathOf = (url: string): string => new URL(url, location.origin).pathname;

export const GuardedLocation = ({ children }: { children: ComponentChildren }): JSX.Element => {
  const inner = useLocation();
  const guard = useMemo(() => guardHistory({ history, pathname: () => location.pathname }), []);
  // The effects of what is inside run first: this one hears «back» before the router, and may stop it.
  useLayoutEffect(() => {
    addEventListener("popstate", guard.onPop);
    return () => removeEventListener("popstate", guard.onPop);
  }, []);
  const guarded = useMemo(
    () => ({
      ...inner,
      route: (url: string, replace?: boolean) => guard.go(pathOf(url), () => inner.route(url, replace)),
    }),
    [inner],
  );
  return <LocationProvider.ctx.Provider value={guarded}>{children}</LocationProvider.ctx.Provider>;
};
