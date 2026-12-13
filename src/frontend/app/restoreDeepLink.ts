// GitHub Pages answers a reloaded inner page with 404.html, which comes back here as ?p=<path>.
// Put that path back in the address bar before the router reads it (ADR-0011).
export const restoreDeepLink = (): void => {
  const params = new URLSearchParams(window.location.search);
  const path = params.get("p");
  if (path === null) return;
  params.delete("p");
  const rest = params.toString();
  const url = import.meta.env.BASE_URL + path.replace(/^\//, "") + (rest ? `?${rest}` : "");
  window.history.replaceState(null, "", url + window.location.hash);
};
