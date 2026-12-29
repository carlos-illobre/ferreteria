// RF-SC-25, RF-SC-36: what the list, and the question before taking them out, say of the sales that will never go in.
export interface TakeOutTexts {
  // On the list.
  count: string;
  name: string;
  detail: string;
  damaged: string;
  ifKnown: string;
  needs: string;
  // Taking them out.
  take: string;
  leave: string;
  ask: string;
  gone: [string, string];
  when: string;
  audit: string;
  failed: string;
  done: string;
}
