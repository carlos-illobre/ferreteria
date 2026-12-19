// Whether this page is the browser's own tab and not the app inside another page's frame (the sample phone of the
// computer's Ingreso, CU-01). One check for every rule that depends on it.
export const isTopPage = (): boolean => globalThis.top === globalThis.self;
