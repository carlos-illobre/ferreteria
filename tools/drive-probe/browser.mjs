// The probe's side of the owner's browser (ADR-0048 §13): one page at a time on 127.0.0.1, reached through the SSH
// port forward. A request that answers a step (Google's return, a form) stays open until the probe has the next
// page, and so does a reload while it works: nothing polls (RNF-28). A form without the run's key is ignored, so a
// page of another site cannot answer for the owner.
export const createBrowser = (key) => {
  let page = "";
  let pending = null;
  let stopped = null;
  let done = false;
  const held = [];
  const send = (response, status, html) => {
    response.writeHead(status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    response.end(html);
  };
  const flush = () => held.splice(0).forEach((response) => send(response, 200, page));
  const hold = (response) => (done ? send(response, 200, page) : held.push(response));
  const answer = (response, kind, values) => {
    if (pending?.kind !== kind) return send(response, 200, page);
    held.push(response);
    const { resolve } = pending;
    pending = null;
    resolve(values);
  };
  const stop = (message) => {
    if (done || stopped) return;
    stopped = new Error(message);
    pending?.reject(stopped);
    pending = null;
  };
  const post = async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const values = Object.fromEntries(new URLSearchParams(body));
    if (values.key !== key) return send(response, 403, page);
    if (values.action !== "cancel") return answer(response, "form", values);
    stop("Cortaste la sonda desde la página.");
    return hold(response);
  };
  const handle = (request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname !== "/") return send(response, 404, "");
    if (request.method === "POST") return post(request, response);
    if (url.searchParams.has("state"))
      return answer(response, "callback", Object.fromEntries(url.searchParams));
    return pending ? send(response, 200, page) : hold(response);
  };
  return {
    handle,
    stop,
    // Once stopped, a held request waits for the last page.
    show: (html) => {
      page = html;
      if (!stopped) flush();
    },
    // The answer to the page on show: Google's return ("callback") or a form ("form").
    next: (kind) =>
      stopped
        ? Promise.reject(stopped)
        : new Promise((resolve, reject) => (pending = { kind, resolve, reject })),
    finish: (html) => {
      done = true;
      page = html;
      flush();
    },
  };
};
