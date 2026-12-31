// ADR-0054 §8, ADR-0034 §9: sends an action as fetch does, and shows how it goes: the bytes that went out, and what the server
// tells while it does it. What it resolves to is the answer the action would have had without being seen, so http.ts goes on
// the same; a server that tells nothing, or a proxy that held it all back until the end, is no different. XMLHttpRequest, for no
// browser says with fetch how much of an upload went out. Out of the first load: who needs it imports it when it does.
import { liveType, type LiveEvent } from "@modules/request-guard/shared/liveEvents";
import type { Send } from "./send";

export interface Live {
  // Of a body with a known size: as many times as the browser says.
  onSent: (sent: number, total: number) => void;
  onTold: (told: unknown) => void;
}

const headersOf = (asked: XMLHttpRequest): Headers => {
  const headers = new Headers();
  for (const [, name, value] of asked.getAllResponseHeaders().matchAll(/^([^:\r\n]+): ?(.*)\r$/gm))
    headers.append(name as string, value as string);
  return headers;
};

const isLive = (asked: XMLHttpRequest): boolean =>
  Boolean(asked.getResponseHeader("Content-Type")?.startsWith(liveType));

// Without the headers of the stream: its Date is of when it began.
const answerOf = ({ status, body }: { status: number; body: string }): Response =>
  new Response(body, { status, headers: { "Content-Type": "application/json" } });

// The whole events in what came so far, from where the last time left it.
const eventReader = (onEvent: (event: LiveEvent) => void): ((text: string) => void) => {
  let read = 0;
  return (text) => {
    for (let end = text.indexOf("\n\n", read); end !== -1; end = text.indexOf("\n\n", read)) {
      const line = text.slice(read, end);
      read = end + 2;
      onEvent(JSON.parse(line.slice("data: ".length)) as LiveEvent);
    }
  };
};

export const sendLive =
  ({ onSent, onTold }: Live): Send =>
  (path, { method = "GET", headers, body }) =>
    new Promise((resolve, reject) => {
      const asked = new XMLHttpRequest();
      asked.open(method, path);
      new Headers(headers).forEach((value, name) => asked.setRequestHeader(name, value));
      asked.setRequestHeader("Accept", liveType);
      const read = eventReader((event) => {
        if ("answer" in event) resolve(answerOf(event.answer));
        else onTold(event.told);
      });
      const lost = (): void => reject(new TypeError("The answer did not come whole."));
      asked.upload.onprogress = ({ loaded, total }) => onSent(loaded, total);
      asked.onprogress = () => {
        if (isLive(asked)) read(asked.responseText);
      };
      asked.onload = () => {
        if (!isLive(asked))
          return resolve(
            new Response(asked.responseText, { status: asked.status, headers: headersOf(asked) }),
          );
        read(asked.responseText);
        // Nothing, if the answer was there.
        lost();
      };
      asked.onerror = lost;
      asked.send(body as XMLHttpRequestBodyInit);
    });
