// GitHub Pages answers a reloaded inner page with 404.html, which comes back here as ?p=<path>.
// Put that path back in the address bar before the router reads it (ADR-0011). RNF-29: only a path of the app's
// own (segments of letters, digits, «-» and «_»); anything else (another host, «//», «\») opens the site's address,
// since a cross-origin URL would make replaceState throw and leave the page blank.
const APP_PATH = /^\/?(?:[\w-]+\/)*[\w-]*$/;

export const restoreDeepLink = (): void => {
  const params = new URLSearchParams(window.location.search);
  const path = params.get("p");
  if (path === null) return;
  params.delete("p");
  const rest = params.toString();
  const own = APP_PATH.test(path) ? path.replace(/^\//, "") : "";
  const url = import.meta.env.BASE_URL + own + (rest ? `?${rest}` : "");
  window.history.replaceState(null, "", url + window.location.hash);
};
